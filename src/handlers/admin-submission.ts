import type { Bot } from "grammy";
import type { MyContext } from "../bot.js";
import { getScenario } from "../config/load-config.js";
import type { Submission } from "../db/types.js";
import { adminSubmissionDoneKeyboard } from "../lib/admin-keyboard.js";
import { formatSubmissionMessage } from "../lib/format-submission.js";
import { isAdmin } from "../lib/is-admin.js";
import { formatStatusChangeFooter, notifyUserStatusChange } from "../lib/notify-user.js";
import { refreshAdminSubmissionDetail } from "./admin-submissions-list.js";

export function registerAdminSubmissionHandlers(bot: Bot<MyContext>): void {
  bot.callbackQuery(/^adm:done:(.+)$/, async (ctx) => {
    const submissionId = ctx.match[1];
    if (!submissionId) {
      return;
    }

    const adminId = ctx.from?.id;
    if (!adminId || !isAdmin(adminId, ctx.env)) {
      await ctx.answerCallbackQuery({ text: "Недостаточно прав", show_alert: true });
      return;
    }

    try {
      const submission = await processSubmissionDone(ctx, submissionId);
      await refreshAdminSubmissionDetail(ctx, submission);
      await ctx.answerCallbackQuery({ text: "Заявка выполнена" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Ошибка";
      if (message.includes("уже обработана")) {
        await ctx.answerCallbackQuery({ text: "Заявка уже обработана", show_alert: true });
        return;
      }
      console.error("[admin] done:", err);
      await ctx.answerCallbackQuery();
      await ctx.reply("Не удалось обновить заявку.");
    }
  });

  bot.callbackQuery(/^adm:reject:(.+)$/, async (ctx) => {
    const submissionId = ctx.match[1];
    if (!submissionId) {
      return;
    }

    const adminId = ctx.from?.id;
    if (!adminId || !isAdmin(adminId, ctx.env)) {
      await ctx.answerCallbackQuery({ text: "Недостаточно прав", show_alert: true });
      return;
    }

    const submission = ctx.submissionsRepo.findById(submissionId);
    if (!submission) {
      await ctx.answerCallbackQuery({ text: "Заявка не найдена", show_alert: true });
      return;
    }
    if (submission.status !== "pending") {
      await ctx.answerCallbackQuery({ text: "Заявка уже обработана", show_alert: true });
      return;
    }

    await ctx.answerCallbackQuery();
    await ctx.conversation.enter("adminReject", submissionId);
  });
}

export async function processSubmissionDone(
  ctx: MyContext,
  submissionId: string,
): Promise<Submission> {
  const submission = ctx.submissionsRepo.updateStatus(submissionId, "done");

  await notifyUserStatusChange({
    api: ctx.api,
    env: ctx.env,
    submission,
  });

  await updateAdminMessage(ctx, submission);
  return submission;
}

export async function processSubmissionReject(
  ctx: MyContext,
  submissionId: string,
  comment: string,
): Promise<Submission> {
  const submission = ctx.submissionsRepo.updateStatus(submissionId, "rejected", comment);

  await notifyUserStatusChange({
    api: ctx.api,
    env: ctx.env,
    submission,
  });

  await updateAdminMessage(ctx, submission);
  return submission;
}

async function updateAdminMessage(ctx: MyContext, submission: Submission): Promise<void> {
  if (submission.adminChatId === null || submission.adminMessageId === null) {
    return;
  }

  let scenario;
  try {
    scenario = getScenario(ctx.botConfig, submission.scenarioId);
  } catch {
    return;
  }

  const baseText = formatSubmissionMessage({
    submissionId: submission.id,
    scenario,
    answers: submission.answers,
    displayAnswers: submission.displayAnswers,
    userId: submission.userId,
    username: submission.username ?? undefined,
    firstName: submission.firstName ?? undefined,
    lastName: submission.lastName ?? undefined,
    env: ctx.env,
    at: new Date(submission.createdAt),
  });

  const text = baseText + formatStatusChangeFooter(submission);

  try {
    await ctx.api.editMessageText(submission.adminChatId, submission.adminMessageId, text, {
      parse_mode: "HTML",
      reply_markup: adminSubmissionDoneKeyboard(submission.userId),
    });
  } catch (err) {
    console.error("[admin] edit message:", err);
  }
}
