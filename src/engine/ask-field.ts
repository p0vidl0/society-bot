import type { Conversation } from "@grammyjs/conversations";
import type { FieldConfig } from "../schema/bot-config.js";
import type { MyContext } from "../bot.js";
import { CB, DEFAULT_MAX_LENGTH } from "../lib/constants.js";
import { choiceKeyboard, fieldStepKeyboard } from "../lib/keyboards.js";

export type AskResult =
  | { ok: true; value: string; display: string }
  | { ok: false; reason: "cancel" };

function maxLen(field: FieldConfig): number {
  return field.maxLength ?? DEFAULT_MAX_LENGTH;
}

function isValidUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export async function askField(
  conversation: Conversation<MyContext, MyContext>,
  ctx: MyContext,
  field: FieldConfig,
): Promise<AskResult> {
  if (field.type === "choice") {
    return askChoice(conversation, ctx, field);
  }

  const hint =
    field.type === "url"
      ? `${field.prompt}\n\nОтправьте ссылку (http/https).`
      : field.prompt;

  await ctx.reply(hint, { reply_markup: fieldStepKeyboard(field) });

  while (true) {
    const update = await conversation.wait();
    if (update.callbackQuery?.data === CB.cancel) {
      await update.answerCallbackQuery();
      return { ok: false, reason: "cancel" };
    }
    if (update.callbackQuery?.data === CB.skip && !field.required) {
      await update.answerCallbackQuery();
      return { ok: true, value: "", display: "—" };
    }
    if (update.callbackQuery) {
      await update.answerCallbackQuery();
      continue;
    }

    const text = update.message?.text?.trim();
    if (!text) {
      await update.reply("Нужен текст. Повторите ввод или нажмите «Отмена».");
      continue;
    }
    if (text.length > maxLen(field)) {
      await update.reply(`Слишком длинно (макс. ${maxLen(field)} символов).`);
      continue;
    }
    if (field.type === "url" && !isValidUrl(text)) {
      await update.reply("Некорректная ссылка. Укажите URL с http:// или https://");
      continue;
    }

    return { ok: true, value: text, display: text };
  }
}

async function askChoice(
  conversation: Conversation<MyContext, MyContext>,
  ctx: MyContext,
  field: FieldConfig,
): Promise<AskResult> {
  await ctx.reply(field.prompt, { reply_markup: choiceKeyboard(field) });

  while (true) {
    const update = await conversation.wait();
    if (update.callbackQuery?.data === CB.cancel) {
      await update.answerCallbackQuery();
      return { ok: false, reason: "cancel" };
    }

    const data = update.callbackQuery?.data;
    if (data?.startsWith("ch:")) {
      const index = Number.parseInt(data.slice(3), 10);
      const opt = field.options?.[index];
      if (opt) {
        await update.answerCallbackQuery();
        return { ok: true, value: opt.value, display: opt.label };
      }
    }

    if (update.callbackQuery) {
      await update.answerCallbackQuery();
    }
    if (update.message?.text) {
      await update.reply("Выберите вариант кнопкой ниже.");
    }
  }
}
