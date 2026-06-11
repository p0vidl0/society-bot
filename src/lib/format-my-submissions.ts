import type { Submission } from "../db/types.js";
import type { Env } from "../env.js";
import type { ScenarioConfig } from "../schema/bot-config.js";
import { escapeHtml } from "./html.js";
import { statusEmoji, statusLabel } from "./submission-status.js";

function formatDate(iso: string, env: Env): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: env.TZ,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function formatSubmissionsList(submissions: Submission[], env: Env): string {
  if (submissions.length === 0) {
    return "У вас пока нет заявок.\n\nЧтобы отправить — выберите тип в меню или /start";
  }

  const lines = submissions.map((s, index) => {
    const date = formatDate(s.createdAt, env);
    return `${index + 1}. ${statusEmoji(s.status)} ${escapeHtml(s.scenarioTitle)} — ${escapeHtml(date)}`;
  });

  return ["<b>Ваши заявки</b>", "", ...lines, "", "Нажмите на заявку для подробностей."].join(
    "\n",
  );
}

export function formatSubmissionDetail(
  submission: Submission,
  scenario: ScenarioConfig,
  env: Env,
): string {
  const date = formatDate(submission.createdAt, env);
  const fieldLines = scenario.fields
    .map((field) => {
      const value = submission.displayAnswers[field.key];
      if (value === undefined || value === "" || value === "—") {
        return null;
      }
      return `• <b>${escapeHtml(field.label)}:</b> ${escapeHtml(value)}`;
    })
    .filter((line): line is string => line !== null);

  const lines = [
    `<b>${escapeHtml(submission.scenarioTitle)}</b>`,
    `${statusEmoji(submission.status)} ${statusLabel(submission.status)}`,
    `Дата: ${escapeHtml(date)}`,
    `ID: <code>${escapeHtml(submission.id)}</code>`,
  ];

  if (submission.status === "rejected" && submission.adminComment) {
    lines.push("", `<b>Комментарий администратора:</b> ${escapeHtml(submission.adminComment)}`);
  }

  if (fieldLines.length > 0) {
    lines.push("", ...fieldLines);
  }

  return lines.join("\n");
}
