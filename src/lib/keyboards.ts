import { InlineKeyboard, Keyboard } from "grammy";
import type { BotConfig, FieldConfig, ScenarioConfig } from "../schema/bot-config.js";
import { ADMIN_SUBMISSIONS_LABEL, CB, MY_SUBMISSIONS_LABEL } from "./constants.js";

/** Постоянное меню пользователя (кнопки сценариев). */
export function replyUserMenuKeyboard(config: BotConfig): Keyboard {
  const kb = new Keyboard();
  const { scenarios } = config;
  for (let i = 0; i < scenarios.length; i++) {
    const scenario = scenarios[i]!;
    kb.text(scenario.menuLabel);
    const isEndOfRow = i % 2 === 1 || i === scenarios.length - 1;
    if (isEndOfRow) {
      kb.row();
    }
  }
  kb.text(MY_SUBMISSIONS_LABEL).row();
  return kb.resized().persistent();
}

/** Постоянное меню администратора. */
export function replyAdminMenuKeyboard(): Keyboard {
  return new Keyboard().text(ADMIN_SUBMISSIONS_LABEL).row().resized().persistent();
}

/** @deprecated Используйте replyUserMenuKeyboard */
export function replyMenuKeyboard(config: BotConfig): Keyboard {
  return replyUserMenuKeyboard(config);
}

export function mainMenuKeyboard(config: BotConfig): InlineKeyboard {
  const kb = new InlineKeyboard();
  for (const scenario of config.scenarios) {
    kb.text(scenario.menuLabel, CB.scenario(scenario.id)).row();
  }
  return kb;
}

export function welcomeKeyboard(config: BotConfig): InlineKeyboard {
  const kb = mainMenuKeyboard(config);
  if (config.bot.welcomeLink) {
    kb.url("Открыть сайт", config.bot.welcomeLink).row();
  }
  return kb;
}

export function fieldStepKeyboard(field: FieldConfig): InlineKeyboard {
  const kb = new InlineKeyboard().text("Отмена", CB.cancel);
  if (!field.required) {
    kb.text("Пропустить", CB.skip);
  }
  return kb;
}

export function choiceKeyboard(field: FieldConfig): InlineKeyboard {
  const kb = new InlineKeyboard();
  const options = field.options ?? [];
  for (let i = 0; i < options.length; i++) {
    const opt = options[i]!;
    kb.text(opt.label, CB.choice(i)).row();
  }
  kb.text("Отмена", CB.cancel);
  return kb;
}

export function previewKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("Отправить", CB.previewSend)
    .text("Начать заново", CB.previewRestart)
    .row()
    .text("Отмена", CB.cancel);
}

export function formatPreview(
  config: BotConfig,
  scenario: ScenarioConfig,
  displayAnswers: Record<string, string>,
): string {
  const lines = scenario.fields
    .map((f) => {
      const val = displayAnswers[f.key];
      if (val === undefined || val === "") {
        return `• ${f.label}: —`;
      }
      return `• ${f.label}: ${val}`;
    })
    .join("\n");

  return `${config.bot.previewIntro}\n\n<b>${scenario.title}</b>\n${lines}`;
}
