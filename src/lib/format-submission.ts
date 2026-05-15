import type { ScenarioConfig } from "../schema/bot-config.js";
import type { Env } from "../env.js";
import { escapeHtml } from "./html.js";

export type SubmissionAnswers = Record<string, string>;

export function buildSubmissionId(scenarioId: string, userId: number, at = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = [
    at.getFullYear(),
    pad(at.getMonth() + 1),
    pad(at.getDate()),
    "-",
    pad(at.getHours()),
    pad(at.getMinutes()),
    pad(at.getSeconds()),
  ].join("");
  return `${stamp}-${userId}-${scenarioId}`;
}

export function formatSubmissionMessage(params: {
  submissionId: string;
  scenario: ScenarioConfig;
  answers: SubmissionAnswers;
  displayAnswers: SubmissionAnswers;
  userId: number;
  username?: string | undefined;
  firstName?: string | undefined;
  lastName?: string | undefined;
  env: Env;
  at?: Date;
}): string {
  const {
    submissionId,
    scenario,
    displayAnswers,
    userId,
    username,
    firstName,
    lastName,
    env,
    at = new Date(),
  } = params;

  const time = new Intl.DateTimeFormat("ru-RU", {
    timeZone: env.TZ,
    dateStyle: "short",
    timeStyle: "medium",
  }).format(at);

  const nameParts = [firstName, lastName].filter(Boolean).join(" ") || "—";
  const userLine = username ? `@${escapeHtml(username)}` : "без username";

  const fieldLines = scenario.fields
    .map((f) => {
      const val = displayAnswers[f.key];
      if (val === undefined || val === "") {
        return null;
      }
      return `• <b>${escapeHtml(f.label)}:</b> ${escapeHtml(val)}`;
    })
    .filter((line): line is string => line !== null);

  return [
    `<b>${escapeHtml(scenario.adminTitle)}</b>`,
    `<code>${escapeHtml(submissionId)}</code>`,
    "",
    ...fieldLines,
    "",
    "—",
    `Пользователь: ${userLine} (${escapeHtml(nameParts)})`,
    `ID: <code>${userId}</code>`,
    `Время: ${escapeHtml(time)} (${escapeHtml(env.TZ)})`,
  ].join("\n");
}
