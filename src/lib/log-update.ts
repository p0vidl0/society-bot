import type { MyContext } from "../bot.js";

function describeUpdate(ctx: MyContext): string {
  const text = ctx.message?.text;
  if (text?.startsWith("/")) {
    return text.split(/\s+/)[0] ?? "command";
  }
  if (ctx.callbackQuery?.data) {
    return `callback:${ctx.callbackQuery.data}`;
  }
  return ctx.update.callback_query ? "callback" : ctx.update.message ? "message" : "update";
}

export function logIncomingUpdate(ctx: MyContext): void {
  const chatId = ctx.chat?.id;
  if (chatId === undefined) {
    return;
  }
  const userId = ctx.from?.id ?? "—";
  const kind = describeUpdate(ctx);
  console.log(`[update] chatId=${chatId} userId=${userId} ${kind}`);
}
