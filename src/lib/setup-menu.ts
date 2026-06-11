import type { Bot } from "grammy";
import type { BotConfig } from "../schema/bot-config.js";
import type { MyContext } from "../bot.js";
import { getScenario } from "../config/load-config.js";

const BOT_COMMANDS = [
  { command: "start", description: "Открыть меню" },
  { command: "menu", description: "Главное меню" },
  { command: "my", description: "Мои заявки" },
  { command: "cancel", description: "Отменить заявку" },
] as const;

export async function setupBotMenu(bot: Bot<MyContext>): Promise<void> {
  await bot.api.setMyCommands([...BOT_COMMANDS]);
  await bot.api.setChatMenuButton({ menu_button: { type: "commands" } });
}

export function registerScenarioMenuHears(
  bot: Bot<MyContext>,
  botConfig: BotConfig,
  onScenario: (ctx: MyContext, scenarioId: string) => Promise<void>,
): void {
  for (const scenario of botConfig.scenarios) {
    bot.hears(scenario.menuLabel, async (ctx) => {
      await onScenario(ctx, scenario.id);
    });
  }
}

export async function enterScenarioFromMenu(
  ctx: MyContext,
  botConfig: BotConfig,
  scenarioId: string,
): Promise<void> {
  try {
    getScenario(botConfig, scenarioId);
  } catch {
    await ctx.reply("Сценарий не найден. Нажмите /start");
    return;
  }
  await ctx.conversation.exitAll();
  await ctx.conversation.enter("scenario", scenarioId);
}
