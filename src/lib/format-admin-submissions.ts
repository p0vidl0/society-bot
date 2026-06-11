import type { Submission } from "../db/types.js";
import type { Env } from "../env.js";
import type { ScenarioConfig } from "../schema/bot-config.js";
import { escapeHtml } from "./html.js";
import { formatStatusChangeFooter } from "./notify-user.js";
import { formatSubmissionMessage } from "./format-submission.js";
import { statusEmoji, statusLabel } from "./submission-status.js";

function formatDate(iso: string, env: Env): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: env.TZ,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(iso));
}

function formatUserLine(submission: Submission): string {
  const nameParts = [submission.firstName, submission.lastName].filter(Boolean).join(" ") || "—";
  const userLine = submission.username ? `@${escapeHtml(submission.username)}` : "без username";
  return `${userLine} (${escapeHtml(nameParts)})`;
}

export function formatAdminSubmissionsList(
  submissions: Submission[],
  env: Env,
  filter: "all" | "pending",
): string {
  const filterLabel = filter === "pending" ? "ожидающие" : "все";

  if (submissions.length === 0) {
    return `Заявок нет (${filterLabel}).`;
  }

  const lines = submissions.map((s, index) => {
    const date = formatDate(s.createdAt, env);
    const user = formatUserLine(s);
    return `${index + 1}. ${statusEmoji(s.status)} ${escapeHtml(s.scenarioTitle)} — ${escapeHtml(date)}\n   ${user}`;
  });

  return [
    `<b>Заявки</b> (${filterLabel})`,
    "",
    ...lines,
    "",
    "Нажмите на заявку для подробностей.",
  ].join("\n");
}

export function formatAdminSubmissionDetail(
  submission: Submission,
  scenario: ScenarioConfig,
  env: Env,
): string {
  const baseText = formatSubmissionMessage({
    submissionId: submission.id,
    scenario,
    answers: submission.answers,
    displayAnswers: submission.displayAnswers,
    userId: submission.userId,
    username: submission.username ?? undefined,
    firstName: submission.firstName ?? undefined,
    lastName: submission.lastName ?? undefined,
    env,
    at: new Date(submission.createdAt),
  });

  if (submission.status === "pending") {
    return `${baseText}\n\n${statusEmoji("pending")} ${statusLabel("pending")}`;
  }

  return baseText + formatStatusChangeFooter(submission);
}
