import { Bot, type Context, type SessionFlavor, session } from "grammy";
import {
  type Conversation,
  type ConversationFlavor,
  conversations,
  createConversation,
} from "@grammyjs/conversations";
import type { SubmissionsRepo } from "./db/submissions-repo.js";
import type { BotConfig } from "./schema/bot-config.js";
import type { Env } from "./env.js";
import { runAdminRejectConversation } from "./engine/admin-reject.js";
import { runScenarioConversation } from "./engine/run-scenario.js";
import { registerAdminSubmissionHandlers } from "./handlers/admin-submission.js";
import {
  registerAdminSubmissionsListHandlers,
  sendAdminWelcome,
} from "./handlers/admin-submissions-list.js";
import { registerMySubmissionsHandlers } from "./handlers/my-submissions.js";
import type { AppDeps } from "./lib/app-deps.js";
import { isAdmin } from "./lib/is-admin.js";
import { RateLimiter } from "./lib/rate-limit.js";
import { CB } from "./lib/constants.js";
import { replyAdminMenuKeyboard, replyUserMenuKeyboard, welcomeKeyboard } from "./lib/keyboards.js";
import { logIncomingUpdate } from "./lib/log-update.js";
import {
  enterScenarioFromMenu,
  registerScenarioMenuHears,
} from "./lib/setup-menu.js";

type SessionData = Record<string, never>;

type BaseContext = Context &
  SessionFlavor<SessionData> & {
    env: Env;
    botConfig: BotConfig;
    rateLimiter: RateLimiter;
    submissionsRepo: SubmissionsRepo;
  };

export type MyContext = ConversationFlavor<BaseContext>;

export function createBot(
  env: Env,
  botConfig: BotConfig,
  submissionsRepo: SubmissionsRepo,
): Bot<MyContext> {
  const bot = new Bot<MyContext>(
    env.BOT_TOKEN,
    env.TELEGRAM_API_ROOT
      ? { client: { apiRoot: env.TELEGRAM_API_ROOT } }
      : undefined,
  );
  const rateLimiter = new RateLimiter(env.SUBMISSIONS_PER_HOUR);
  const deps: AppDeps = { botConfig, env, rateLimiter, submissionsRepo };

  async function scenarioConversation(
    conversation: Conversation<MyContext, MyContext>,
    ctx: MyContext,
    scenarioId: string,
  ): Promise<void> {
    await runScenarioConversation(conversation, ctx, scenarioId, deps);
  }

  async function adminRejectConversation(
    conversation: Conversation<MyContext, MyContext>,
    ctx: MyContext,
    submissionId: string,
  ): Promise<void> {
    await runAdminRejectConversation(conversation, ctx, submissionId);
  }

  bot.use(async (ctx, next) => {
    ctx.env = env;
    ctx.botConfig = botConfig;
    ctx.rateLimiter = rateLimiter;
    ctx.submissionsRepo = submissionsRepo;
    logIncomingUpdate(ctx);
    await next();
  });

  bot.use(session({ initial: (): SessionData => ({}) }));
  bot.use(conversations());
  bot.use(createConversation(scenarioConversation, "scenario"));
  bot.use(createConversation(adminRejectConversation, "adminReject"));

  bot.command("start", async (ctx) => {
    await ctx.conversation.exitAll();
    await sendWelcome(ctx);
  });

  bot.command("menu", async (ctx) => {
    await ctx.conversation.exitAll();
    await sendWelcome(ctx);
  });

  bot.command("cancel", async (ctx) => {
    await ctx.conversation.exitAll();
    const userId = ctx.from?.id;
    if (userId && isAdmin(userId, env)) {
      await ctx.reply("Действие отменено.", {
        reply_markup: replyAdminMenuKeyboard(),
      });
      return;
    }
    await ctx.reply(botConfig.bot.cancelMessage, {
      reply_markup: replyUserMenuKeyboard(botConfig),
    });
  });

  registerScenarioMenuHears(bot, botConfig, (ctx, scenarioId) =>
    enterScenarioFromMenu(ctx, botConfig, scenarioId),
  );
  registerMySubmissionsHandlers(bot);
  registerAdminSubmissionHandlers(bot);
  registerAdminSubmissionsListHandlers(bot);

  bot.callbackQuery(CB.menu, async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.conversation.exitAll();
    await sendWelcome(ctx);
  });

  bot.callbackQuery(/^sc:(.+)$/, async (ctx) => {
    const scenarioId = ctx.match[1];
    if (!scenarioId) {
      return;
    }
    const userId = ctx.from?.id;
    if (userId && isAdmin(userId, env)) {
      await ctx.answerCallbackQuery({ text: "Недоступно администраторам", show_alert: true });
      return;
    }
    await ctx.answerCallbackQuery();
    await enterScenarioFromMenu(ctx, botConfig, scenarioId);
  });

  bot.on("message", async (ctx) => {
    if (ctx.message.text?.startsWith("/")) {
      return;
    }
    const userId = ctx.from?.id;
    if (userId && isAdmin(userId, env)) {
      await ctx.reply("Используйте /submissions для списка заявок.");
      return;
    }
    await ctx.reply("Выберите тип заявки: /start");
  });

  bot.catch((err) => {
    console.error("[bot]", err.error);
  });

  return bot;
}


async function sendWelcome(ctx: MyContext): Promise<void> {
  const userId = ctx.from?.id;
  if (userId && isAdmin(userId, ctx.env)) {
    await sendAdminWelcome(ctx);
    return;
  }

  const { botConfig } = ctx;
  await ctx.reply(botConfig.bot.welcome, {
    reply_markup: replyUserMenuKeyboard(botConfig),
  });
  if (botConfig.bot.welcomeLink) {
    await ctx.reply("Календарь:", {
      reply_markup: welcomeKeyboard(botConfig),
    });
  }
}
