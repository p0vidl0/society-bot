import type { Env } from "../env.js";

export function isAdmin(userId: number, env: Env): boolean {
  if (env.ADMIN_USER_IDS.includes(userId)) {
    return true;
  }
  return userId === env.ADMIN_CHAT_ID;
}
