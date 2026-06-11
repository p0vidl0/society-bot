import { InlineKeyboard, type Bot } from "grammy";
import { getScenario } from "../config/load-config.js";
import type { MyContext } from "../bot.js";
import { CB, MY_SUBMISSIONS_LABEL } from "../lib/constants.js";
import {
  formatSubmissionDetail,
  formatSubmissionsList,
} from "../lib/format-my-submissions.js";
import { replyUserMenuKeyboard } from "../lib/keyboards.js";
import { rejectIfAdmin } from "../lib/user-guard.js";

export function registerMySubmissionsHandlers(bot: Bot<MyContext>): void {
  bot.command("my", async (ctx) => {
    if (await rejectIfAdmin(ctx)) {
      return;
    }
    await sendSubmissionsList(ctx);
  });

  bot.hears(MY_SUBMISSIONS_LABEL, async (ctx) => {
    if (await rejectIfAdmin(ctx)) {
      return;
    }
    await sendSubmissionsList(ctx);
  });

  bot.callbackQuery(CB.myList, async (ctx) => {
    if (await rejectIfAdmin(ctx)) {
      return;
    }
    await ctx.answerCallbackQuery();
    await sendSubmissionsList(ctx, { edit: true });
  });

  bot.callbackQuery(/^my:view:(.+)$/, async (ctx) => {
    if (await rejectIfAdmin(ctx)) {
      return;
    }
    const submissionId = ctx.match[1];
    if (!submissionId) {
      return;
    }
    await ctx.answerCallbackQuery();

    const userId = ctx.from?.id;
    if (!userId) {
      return;
    }

    const submission = ctx.submissionsRepo.findById(submissionId);
    if (!submission || submission.userId !== userId) {
      await ctx.reply("Заявка не найдена.");
      return;
    }

    let scenario;
    try {
      scenario = getScenario(ctx.botConfig, submission.scenarioId);
    } catch {
      await ctx.reply("Сценарий заявки больше не доступен.");
      return;
    }

    const text = formatSubmissionDetail(submission, scenario, ctx.env);
    const keyboard = new InlineKeyboard().text("← К списку", CB.myList);

    if (ctx.callbackQuery.message) {
      await ctx.editMessageText(text, {
        parse_mode: "HTML",
        reply_markup: keyboard,
      });
    } else {
      await ctx.reply(text, {
        parse_mode: "HTML",
        reply_markup: keyboard,
      });
    }
  });
}

async function sendSubmissionsList(
  ctx: MyContext,
  options?: { edit?: boolean },
): Promise<void> {
  const userId = ctx.from?.id;
  if (!userId) {
    return;
  }

  const submissions = ctx.submissionsRepo.listByUserId(userId);
  const text = formatSubmissionsList(submissions, ctx.env);

  const keyboard = new InlineKeyboard();
  for (const submission of submissions.slice(0, 10)) {
    keyboard
      .text(
        `${submission.scenarioTitle.slice(0, 24)}`,
        CB.myView(submission.id),
      )
      .row();
  }

  const replyMarkup = submissions.length > 0 ? keyboard : replyUserMenuKeyboard(ctx.botConfig);

  if (options?.edit && ctx.callbackQuery?.message) {
    const editOpts =
      submissions.length > 0
        ? { parse_mode: "HTML" as const, reply_markup: keyboard }
        : { parse_mode: "HTML" as const };
    await ctx.editMessageText(text, editOpts);
    return;
  }

  await ctx.reply(text, {
    parse_mode: "HTML",
    reply_markup: replyMarkup,
  });
}
