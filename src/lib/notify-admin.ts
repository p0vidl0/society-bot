import type { Api } from "grammy";
import type { SubmissionsRepo } from "../db/submissions-repo.js";
import type { ScenarioConfig } from "../schema/bot-config.js";
import type { Env } from "../env.js";
import type { User } from "grammy/types";
import { adminSubmissionKeyboard } from "./admin-keyboard.js";
import { formatSubmissionMessage, type SubmissionAnswers } from "./format-submission.js";

export async function notifyAdmin(params: {
  api: Api;
  env: Env;
  submissionsRepo: SubmissionsRepo;
  submissionId: string;
  scenario: ScenarioConfig;
  answers: SubmissionAnswers;
  displayAnswers: SubmissionAnswers;
  from: User;
}): Promise<void> {
  const {
    api,
    env,
    submissionsRepo,
    submissionId,
    scenario,
    answers,
    displayAnswers,
    from,
  } = params;

  // Не слать в группу, если заявку отправил сам админ (тест бота).
  // В личный чат админа (chatId === userId) — всё равно доставляем.
  if (env.ADMIN_USER_IDS.includes(from.id) && env.ADMIN_CHAT_ID !== from.id) {
    console.log(
      `[notify] пропуск: заявка от админа userId=${from.id} (ADMIN_USER_IDS), чат ${env.ADMIN_CHAT_ID}`,
    );
    return;
  }

  const text = formatSubmissionMessage({
    submissionId,
    scenario,
    answers,
    displayAnswers,
    userId: from.id,
    username: from.username,
    firstName: from.first_name,
    lastName: from.last_name,
    env,
  });

  const message = await api.sendMessage(env.ADMIN_CHAT_ID, text, {
    parse_mode: "HTML",
    reply_markup: adminSubmissionKeyboard(submissionId, from.id),
  });

  submissionsRepo.setAdminMessage(submissionId, env.ADMIN_CHAT_ID, message.message_id);

  console.log(
    `[notify] отправлено в chatId=${env.ADMIN_CHAT_ID} submissionId=${submissionId} scenario=${scenario.id}`,
  );
}
