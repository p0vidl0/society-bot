import { readFile } from "node:fs/promises";
import path from "node:path";
import yaml from "js-yaml";
import { botConfigSchema, type BotConfig } from "../schema/bot-config.js";

export async function loadBotConfig(configPath: string): Promise<BotConfig> {
  const resolved = path.resolve(configPath);
  let raw: string;
  try {
    raw = await readFile(resolved, "utf8");
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Не удалось прочитать конфиг ${resolved}: ${msg}`);
  }

  let data: unknown;
  try {
    data = yaml.load(raw);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Ошибка разбора YAML ${resolved}: ${msg}`);
  }

  const parsed = botConfigSchema.safeParse(data);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Невалидный конфиг ${resolved}:\n${lines.join("\n")}`);
  }

  return parsed.data;
}

export function getScenario(config: BotConfig, id: string) {
  const scenario = config.scenarios.find((s) => s.id === id);
  if (!scenario) {
    throw new Error(`Сценарий не найден: ${id}`);
  }
  return scenario;
}
