import type { Api } from "grammy";
import type { Submission } from "../db/types.js";
import type { Env } from "../env.js";
import { escapeHtml } from "./html.js";
import { statusEmoji, statusLabel } from "./submission-status.js";

function formatDate(iso: string, env: Env): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: env.TZ,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(iso));
}

export async function notifyUserStatusChange(params: {
  api: Api;
  env: Env;
  submission: Submission;
}): Promise<void> {
  const { api, env, submission } = params;
  const date = formatDate(submission.createdAt, env);
  const title = escapeHtml(submission.scenarioTitle);

  if (submission.status === "done") {
    const text = [
      `${statusEmoji("done")} <b>Заявка выполнена</b>`,
      "",
      `«${title}» от ${escapeHtml(date)}`,
      "",
      `ID: <code>${escapeHtml(submission.id)}</code>`,
      "",
      "Спасибо за участие! Посмотреть все заявки: /my",
    ].join("\n");

    await api.sendMessage(submission.userId, text, { parse_mode: "HTML" });
    return;
  }

  if (submission.status === "rejected") {
    const comment = submission.adminComment?.trim() || "—";
    const text = [
      `${statusEmoji("rejected")} <b>Заявка отклонена</b>`,
      "",
      `«${title}» от ${escapeHtml(date)}`,
      "",
      `<b>Комментарий:</b> ${escapeHtml(comment)}`,
      "",
      `ID: <code>${escapeHtml(submission.id)}</code>`,
      "",
      "Подробности: /my",
    ].join("\n");

    await api.sendMessage(submission.userId, text, { parse_mode: "HTML" });
    return;
  }

  throw new Error(`Неожиданный статус для уведомления: ${submission.status as string}`);
}

export function formatStatusChangeFooter(submission: Submission): string {
  const lines = [
    "",
    "—",
    `${statusEmoji(submission.status)} ${statusLabel(submission.status)}`,
  ];
  if (submission.status === "rejected" && submission.adminComment) {
    lines.push(`Комментарий: ${submission.adminComment}`);
  }
  return lines.join("\n");
}
