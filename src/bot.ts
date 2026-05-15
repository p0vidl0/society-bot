import { Bot, type Context, type SessionFlavor, session } from "grammy";
import {
  type Conversation,
  type ConversationFlavor,
  conversations,
  createConversation,
} from "@grammyjs/conversations";
import type { BotConfig } from "./schema/bot-config.js";
import type { Env } from "./env.js";
import { runScenarioConversation } from "./engine/run-scenario.js";
import type { AppDeps } from "./lib/app-deps.js";
import { RateLimiter } from "./lib/rate-limit.js";
import { CB } from "./lib/constants.js";
import { replyMenuKeyboard, welcomeKeyboard } from "./lib/keyboards.js";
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
  };

export type MyContext = ConversationFlavor<BaseContext>;

export function createBot(env: Env, botConfig: BotConfig): Bot<MyContext> {
  const bot = new Bot<MyContext>(env.BOT_TOKEN);
  const rateLimiter = new RateLimiter(env.SUBMISSIONS_PER_HOUR);
  const deps: AppDeps = { botConfig, env, rateLimiter };

  async function scenarioConversation(
    conversation: Conversation<MyContext, MyContext>,
    ctx: MyContext,
    scenarioId: string,
  ): Promise<void> {
    await runScenarioConversation(conversation, ctx, scenarioId, deps);
  }

  bot.use(async (ctx, next) => {
    ctx.env = env;
    ctx.botConfig = botConfig;
    ctx.rateLimiter = rateLimiter;
    logIncomingUpdate(ctx);
    await next();
  });

  bot.use(session({ initial: (): SessionData => ({}) }));
  bot.use(conversations());
  bot.use(createConversation(scenarioConversation, "scenario"));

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
    await ctx.reply(botConfig.bot.cancelMessage, {
      reply_markup: replyMenuKeyboard(botConfig),
    });
  });

  registerScenarioMenuHears(bot, botConfig, (ctx, scenarioId) =>
    enterScenarioFromMenu(ctx, botConfig, scenarioId),
  );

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
    await ctx.answerCallbackQuery();
    await enterScenarioFromMenu(ctx, botConfig, scenarioId);
  });

  bot.on("message", async (ctx) => {
    if (ctx.message.text?.startsWith("/")) {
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
  const { botConfig } = ctx;
  await ctx.reply(botConfig.bot.welcome, {
    reply_markup: replyMenuKeyboard(botConfig),
  });
  if (botConfig.bot.welcomeLink) {
    await ctx.reply("Календарь:", {
      reply_markup: welcomeKeyboard(botConfig),
    });
  }
}
