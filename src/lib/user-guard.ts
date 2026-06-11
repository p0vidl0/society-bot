import type { MyContext } from "../bot.js";
import { isAdmin } from "./is-admin.js";

export async function rejectIfAdmin(ctx: MyContext): Promise<boolean> {
  const userId = ctx.from?.id;
  if (!userId || !isAdmin(userId, ctx.env)) {
    return false;
  }

  await ctx.reply("Эта функция недоступна администраторам. Используйте /submissions");
  return true;
}
