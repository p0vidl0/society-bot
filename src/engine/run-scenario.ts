import type { Conversation } from "@grammyjs/conversations";
import { getScenario } from "../config/load-config.js";
import type { MyContext } from "../bot.js";
import type { AppDeps } from "../lib/app-deps.js";
import { CB } from "../lib/constants.js";
import { formatPreview, previewKeyboard, replyMenuKeyboard } from "../lib/keyboards.js";
import { notifyAdmin } from "../lib/notify-admin.js";
import { askField } from "./ask-field.js";

export async function runScenarioConversation(
  conversation: Conversation<MyContext, MyContext>,
  ctx: MyContext,
  scenarioId: string,
  deps: AppDeps,
): Promise<void> {
  const { botConfig, env, rateLimiter } = deps;

  const scenario = getScenario(botConfig, scenarioId);
  const answers: Record<string, string> = {};
  const displayAnswers: Record<string, string> = {};

  for (const field of scenario.fields) {
    const result = await askField(conversation, ctx, field);
    if (!result.ok) {
      await ctx.reply(botConfig.bot.cancelMessage, {
        reply_markup: replyMenuKeyboard(botConfig),
      });
      return;
    }
    if (result.value !== "") {
      answers[field.key] = result.value;
    }
    displayAnswers[field.key] = result.display;
  }

  let submitCtx = ctx;

  while (true) {
    const previewText = formatPreview(botConfig, scenario, displayAnswers);
    await submitCtx.reply(previewText, {
      parse_mode: "HTML",
      reply_markup: previewKeyboard(),
    });

    const previewUpdate = await conversation.wait();
    const action = previewUpdate.callbackQuery?.data;
    if (previewUpdate.callbackQuery) {
      await previewUpdate.answerCallbackQuery();
    }

    if (action === CB.cancel) {
      await previewUpdate.reply(botConfig.bot.cancelMessage, {
        reply_markup: replyMenuKeyboard(botConfig),
      });
      return;
    }
    if (action === CB.previewRestart) {
      await previewUpdate.reply("Выберите тип заявки в меню ниже или /start", {
        reply_markup: replyMenuKeyboard(botConfig),
      });
      return;
    }
    if (action === CB.previewSend) {
      submitCtx = previewUpdate;
      break;
    }
    if (previewUpdate.message?.text) {
      await previewUpdate.reply("Используйте кнопки под сообщением.");
    }
  }

  const userId = submitCtx.from?.id;
  if (!userId || !submitCtx.from) {
    await submitCtx.reply("Не удалось определить пользователя.");
    return;
  }

  const limit = rateLimiter.check(userId);
  if (!limit.allowed) {
    const wait = rateLimiter.formatRetryAfter(limit.retryAfterMs ?? 0);
    await submitCtx.reply(`Слишком много заявок. Попробуйте через ${wait}.`);
    return;
  }

  await conversation.external(async (c) => {
    await notifyAdmin({
      api: c.api,
      env,
      scenario,
      answers,
      displayAnswers,
      from: submitCtx.from!,
    });
  });

  rateLimiter.record(userId);
  await submitCtx.reply(botConfig.bot.successMessage, {
    reply_markup: replyMenuKeyboard(botConfig),
  });
}
