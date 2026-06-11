import { run } from "@grammyjs/runner";
import { loadBotConfig } from "./config/load-config.js";
import { openDatabase, closeDatabase } from "./db/database.js";
import { SubmissionsRepo } from "./db/submissions-repo.js";
import { loadEnv } from "./env.js";
import { createBot } from "./bot.js";
import { setupBotMenu } from "./lib/setup-menu.js";

async function main(): Promise<void> {
  const env = loadEnv();
  const botConfig = await loadBotConfig(env.SCENARIOS_CONFIG_PATH);

  console.log(
    `Загружено сценариев: ${botConfig.scenarios.length} (${botConfig.scenarios.map((s) => s.id).join(", ")})`,
  );

  const db = openDatabase(env.DATABASE_PATH);
  const submissionsRepo = new SubmissionsRepo(db);
  console.log(`База данных: ${env.DATABASE_PATH}`);

  const bot = createBot(env, botConfig, submissionsRepo);
  await setupBotMenu(bot, env);

  const runner = run(bot);

  const stop = () => {
    console.log("Остановка бота…");
    runner.stop();
    closeDatabase();
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);

  await runner.task();
  console.log("Бот остановлен.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
