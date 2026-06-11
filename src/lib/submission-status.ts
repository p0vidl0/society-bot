import type { SubmissionStatus } from "../db/types.js";

const STATUS_LABELS: Record<SubmissionStatus, string> = {
  pending: "На рассмотрении",
  done: "Выполнена",
  rejected: "Отклонена",
};

const STATUS_EMOJI: Record<SubmissionStatus, string> = {
  pending: "🟡",
  done: "✅",
  rejected: "❌",
};

export function statusLabel(status: SubmissionStatus): string {
  return STATUS_LABELS[status];
}

export function statusEmoji(status: SubmissionStatus): string {
  return STATUS_EMOJI[status];
}

export function statusLine(status: SubmissionStatus, adminComment?: string | null): string {
  const base = `${statusEmoji(status)} ${statusLabel(status)}`;
  if (status === "rejected" && adminComment) {
    return `${base}\nКомментарий: ${adminComment}`;
  }
  return base;
}
