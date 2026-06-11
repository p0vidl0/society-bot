import { InlineKeyboard } from "grammy";
import type { SubmissionStatus } from "../db/types.js";
import { CB } from "./constants.js";

export function adminSubmissionKeyboard(submissionId: string, userId: number): InlineKeyboard {
  return new InlineKeyboard()
    .text("✅ Выполнено", CB.adminDone(submissionId))
    .text("❌ Отклонить", CB.adminReject(submissionId))
    .row()
    .url("Написать пользователю", `tg://user?id=${userId}`);
}

export function adminSubmissionDoneKeyboard(userId: number): InlineKeyboard {
  return new InlineKeyboard().url("Написать пользователю", `tg://user?id=${userId}`);
}

export function adminSubmissionDetailKeyboard(
  submissionId: string,
  userId: number,
  status: SubmissionStatus,
): InlineKeyboard {
  const kb =
    status === "pending"
      ? new InlineKeyboard()
          .text("✅ Выполнено", CB.adminDone(submissionId))
          .text("❌ Отклонить", CB.adminReject(submissionId))
      : new InlineKeyboard();

  return kb
    .row()
    .url("Написать пользователю", `tg://user?id=${userId}`)
    .row()
    .text("← К списку", CB.adminList);
}

export function adminListFilterKeyboard(filter: "all" | "pending"): InlineKeyboard {
  return new InlineKeyboard()
    .text(filter === "pending" ? "• Ожидающие" : "Ожидающие", CB.adminListPending)
    .text(filter === "all" ? "• Все" : "Все", CB.adminListAll);
}

