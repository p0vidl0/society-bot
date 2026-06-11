import { InlineKeyboard } from "grammy";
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
