import type { Conversation } from "@grammyjs/conversations";
import type { MyContext } from "../bot.js";
import { DEFAULT_MAX_LENGTH } from "../lib/constants.js";
import { isAdmin } from "../lib/is-admin.js";
import { processSubmissionReject } from "../handlers/admin-submission.js";
import { editAdminSubmissionDetailMessage } from "../handlers/admin-submissions-list.js";

const REJECT_COMMENT_MAX = Math.min(1000, DEFAULT_MAX_LENGTH);

export async function runAdminRejectConversation(
  conversation: Conversation<MyContext, MyContext>,
  ctx: MyContext,
  submissionId: string,
): Promise<void> {
  const adminId = ctx.from?.id;
  if (!adminId || !isAdmin(adminId, ctx.env)) {
    await ctx.reply("Недостаточно прав.");
    return;
  }

  const submission = ctx.submissionsRepo.findById(submissionId);
  if (!submission) {
    await ctx.reply("Заявка не найдена.");
    return;
  }
  if (submission.status !== "pending") {
    await ctx.reply("Заявка уже обработана.");
    return;
  }

  const detailMessage = ctx.callbackQuery?.message;
  const detailChatId = detailMessage?.chat.id;
  const detailMessageId = detailMessage?.message_id;

  await ctx.reply(
    "Введите комментарий для пользователя (причину отклонения).\n\nДля отмены — /cancel",
  );

  while (true) {
    const update = await conversation.wait();

    if (update.message?.text?.startsWith("/cancel")) {
      await update.reply("Отклонение отменено.");
      return;
    }

    const text = update.message?.text?.trim();
    if (!text) {
      await update.reply("Нужен текст. Введите комментарий или /cancel");
      continue;
    }
    if (text.length > REJECT_COMMENT_MAX) {
      await update.reply(`Слишком длинно (макс. ${REJECT_COMMENT_MAX} символов).`);
      continue;
    }

    const updated = await conversation.external(async (c) =>
      processSubmissionReject(c, submissionId, text),
    );
    if (detailChatId !== undefined && detailMessageId !== undefined) {
      await conversation.external(async (c) => {
        await editAdminSubmissionDetailMessage(c, updated, detailChatId, detailMessageId);
      });
    }
    await update.reply("Заявка отклонена, пользователь уведомлён.");
    return;
  }
}
