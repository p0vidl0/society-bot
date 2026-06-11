import { config as loadDotenv } from "dotenv";
import { z } from "zod";

loadDotenv();

const envSchema = z.object({
  BOT_TOKEN: z.string().min(1),
  TELEGRAM_API_ROOT: z.preprocess(
    (v) => (typeof v === "string" && v.trim() !== "" ? v.trim() : undefined),
    z.string().url().optional(),
  ),
  ADMIN_CHAT_ID: z.coerce.number().int(),
  ADMIN_USER_IDS: z
    .string()
    .optional()
    .transform((v) =>
      v
        ? v
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .map((s) => Number.parseInt(s, 10))
            .filter((n) => !Number.isNaN(n))
        : [],
    ),
  SUBMISSIONS_PER_HOUR: z.coerce.number().int().min(1).max(100).default(5),
  TZ: z.string().default("Asia/Omsk"),
  SCENARIOS_CONFIG_PATH: z.string().default("./config/scenarios.yaml"),
  DATABASE_PATH: z.string().default("./data/submissions.db"),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error("Ошибка переменных окружения:", parsed.error.flatten().fieldErrors);
    process.exit(1);
  }
  return parsed.data;
}
