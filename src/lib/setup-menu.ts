import type { Bot } from "grammy";
import type { BotConfig } from "../schema/bot-config.js";
import type { MyContext } from "../bot.js";
import type { Env } from "../env.js";
import { getScenario } from "../config/load-config.js";
import { getAdminUserIds } from "./is-admin.js";
import { rejectIfAdmin } from "./user-guard.js";

const USER_COMMANDS = [
  { command: "start", description: "Открыть меню" },
  { command: "menu", description: "Главное меню" },
  { command: "my", description: "Мои заявки" },
  { command: "cancel", description: "Отменить заявку" },
] as const;

const ADMIN_COMMANDS = [
  { command: "start", description: "Открыть меню" },
  { command: "menu", description: "Главное меню" },
  { command: "submissions", description: "Список заявок" },
  { command: "cancel", description: "Отменить действие" },
] as const;

export async function setupBotMenu(bot: Bot<MyContext>, env: Env): Promise<void> {
  await bot.api.setMyCommands([...USER_COMMANDS]);

  for (const adminId of getAdminUserIds(env)) {
    await bot.api.setMyCommands([...ADMIN_COMMANDS], {
      scope: { type: "chat", chat_id: adminId },
    });
  }

  await bot.api.setChatMenuButton({ menu_button: { type: "commands" } });
}

export function registerScenarioMenuHears(
  bot: Bot<MyContext>,
  botConfig: BotConfig,
  onScenario: (ctx: MyContext, scenarioId: string) => Promise<void>,
): void {
  for (const scenario of botConfig.scenarios) {
    bot.hears(scenario.menuLabel, async (ctx) => {
      if (await rejectIfAdmin(ctx)) {
        return;
      }
      await onScenario(ctx, scenario.id);
    });
  }
}

export async function enterScenarioFromMenu(
  ctx: MyContext,
  botConfig: BotConfig,
  scenarioId: string,
): Promise<void> {
  if (await rejectIfAdmin(ctx)) {
    return;
  }

  try {
    getScenario(botConfig, scenarioId);
  } catch {
    await ctx.reply("Сценарий не найден. Нажмите /start");
    return;
  }
  await ctx.conversation.exitAll();
  await ctx.conversation.enter("scenario", scenarioId);
}
