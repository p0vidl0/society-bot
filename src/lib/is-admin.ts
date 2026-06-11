import type { Env } from "../env.js";

export function isAdmin(userId: number, env: Env): boolean {
  if (env.ADMIN_USER_IDS.includes(userId)) {
    return true;
  }
  return userId === env.ADMIN_CHAT_ID;
}

export function getAdminUserIds(env: Env): number[] {
  const ids = new Set(env.ADMIN_USER_IDS);
  if (env.ADMIN_CHAT_ID > 0) {
    ids.add(env.ADMIN_CHAT_ID);
  }
  return [...ids];
}
