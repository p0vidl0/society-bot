import type { SubmissionsRepo } from "../db/submissions-repo.js";
import type { BotConfig } from "../schema/bot-config.js";
import type { Env } from "../env.js";
import type { RateLimiter } from "./rate-limit.js";

/** Зависимости бота, общие для handlers и conversations (через замыкание). */
export type AppDeps = {
  botConfig: BotConfig;
  env: Env;
  rateLimiter: RateLimiter;
  submissionsRepo: SubmissionsRepo;
};
