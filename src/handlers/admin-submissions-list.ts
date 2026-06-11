import type { Bot } from "grammy";
import { getScenario } from "../config/load-config.js";
import type { MyContext } from "../bot.js";
import type { Submission } from "../db/types.js";
import {
  adminListFilterKeyboard,
  adminSubmissionDetailKeyboard,
} from "../lib/admin-keyboard.js";
import { ADMIN_SUBMISSIONS_LABEL, CB } from "../lib/constants.js";
import {
  formatAdminSubmissionDetail,
  formatAdminSubmissionsList,
} from "../lib/format-admin-submissions.js";
import { isAdmin } from "../lib/is-admin.js";
import { replyAdminMenuKeyboard } from "../lib/keyboards.js";

type ListFilter = "all" | "pending";

export function registerAdminSubmissionsListHandlers(bot: Bot<MyContext>): void {
  bot.command("submissions", async (ctx) => {
    if (!requireAdmin(ctx)) {
      return;
    }
    await sendAdminSubmissionsList(ctx, "pending");
  });

  bot.hears(ADMIN_SUBMISSIONS_LABEL, async (ctx) => {
    if (!requireAdmin(ctx)) {
      return;
    }
    await sendAdminSubmissionsList(ctx, "pending");
  });

  bot.callbackQuery(CB.adminList, async (ctx) => {
    if (!requireAdmin(ctx)) {
      return;
    }
    await ctx.answerCallbackQuery();
    await sendAdminSubmissionsList(ctx, "pending", { edit: true });
  });

  bot.callbackQuery(CB.adminListAll, async (ctx) => {
    if (!requireAdmin(ctx)) {
      return;
    }
    await ctx.answerCallbackQuery();
    await sendAdminSubmissionsList(ctx, "all", { edit: true });
  });

  bot.callbackQuery(CB.adminListPending, async (ctx) => {
    if (!requireAdmin(ctx)) {
      return;
    }
    await ctx.answerCallbackQuery();
    await sendAdminSubmissionsList(ctx, "pending", { edit: true });
  });

  bot.callbackQuery(/^adm:view:(.+)$/, async (ctx) => {
    if (!requireAdmin(ctx)) {
      return;
    }
    const submissionId = ctx.match[1];
    if (!submissionId) {
      return;
    }
    await ctx.answerCallbackQuery();
    await sendAdminSubmissionDetail(ctx, submissionId, { edit: true });
  });
}

export async function sendAdminSubmissionsList(
  ctx: MyContext,
  filter: ListFilter,
  options?: { edit?: boolean },
): Promise<void> {
  const submissions = ctx.submissionsRepo.listAll({
    ...(filter === "pending" ? { status: "pending" as const } : {}),
    limit: 20,
  });

  const text = formatAdminSubmissionsList(submissions, ctx.env, filter);
  const keyboard = adminListFilterKeyboard(filter);

  for (const submission of submissions) {
    const label = `${statusEmojiShort(submission)} ${submission.scenarioTitle.slice(0, 28)}`;
    keyboard.text(label, CB.adminView(submission.id)).row();
  }

  const replyOpts = {
    parse_mode: "HTML" as const,
    reply_markup: keyboard,
  };

  if (options?.edit && ctx.callbackQuery?.message) {
    await ctx.editMessageText(text, replyOpts);
    return;
  }

  await ctx.reply(text, replyOpts);
}

export async function sendAdminSubmissionDetail(
  ctx: MyContext,
  submissionId: string,
  options?: { edit?: boolean },
): Promise<void> {
  const submission = ctx.submissionsRepo.findById(submissionId);
  if (!submission) {
    await ctx.reply("Заявка не найдена.");
    return;
  }

  let scenario;
  try {
    scenario = getScenario(ctx.botConfig, submission.scenarioId);
  } catch {
    await ctx.reply("Сценарий заявки больше не доступен.");
    return;
  }

  const text = formatAdminSubmissionDetail(submission, scenario, ctx.env);
  const replyOpts = {
    parse_mode: "HTML" as const,
    reply_markup: adminSubmissionDetailKeyboard(
      submission.id,
      submission.userId,
      submission.status,
    ),
  };

  if (options?.edit && ctx.callbackQuery?.message) {
    await ctx.editMessageText(text, replyOpts);
    return;
  }

  await ctx.reply(text, replyOpts);
}

export async function refreshAdminSubmissionDetail(
  ctx: MyContext,
  submission: Submission,
): Promise<void> {
  const message = ctx.callbackQuery?.message;
  if (!message) {
    return;
  }
  await editAdminSubmissionDetailMessage(ctx, submission, message.chat.id, message.message_id);
}

export async function editAdminSubmissionDetailMessage(
  ctx: MyContext,
  submission: Submission,
  chatId: number,
  messageId: number,
): Promise<void> {
  let scenario;
  try {
    scenario = getScenario(ctx.botConfig, submission.scenarioId);
  } catch {
    return;
  }

  const text = formatAdminSubmissionDetail(submission, scenario, ctx.env);
  try {
    await ctx.api.editMessageText(chatId, messageId, text, {
      parse_mode: "HTML",
      reply_markup: adminSubmissionDetailKeyboard(
        submission.id,
        submission.userId,
        submission.status,
      ),
    });
  } catch (err) {
    console.error("[admin] refresh detail:", err);
  }
}

function requireAdmin(ctx: MyContext): boolean {
  const userId = ctx.from?.id;
  if (!userId || !isAdmin(userId, ctx.env)) {
    return false;
  }
  return true;
}

function statusEmojiShort(submission: Submission): string {
  if (submission.status === "pending") {
    return "🟡";
  }
  if (submission.status === "done") {
    return "✅";
  }
  return "❌";
}

export function sendAdminWelcome(ctx: MyContext): Promise<unknown> {
  return ctx.reply(
    "Панель администратора.\n\nЗдесь вы можете просматривать и обрабатывать заявки пользователей.",
    { reply_markup: replyAdminMenuKeyboard() },
  );
}
