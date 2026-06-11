import type { DatabaseSync } from "node:sqlite";
import type {
  CreateSubmissionInput,
  Submission,
  SubmissionAnswers,
  SubmissionStatus,
} from "./types.js";

type SubmissionRow = {
  id: string;
  user_id: number;
  user_username: string | null;
  user_first_name: string | null;
  user_last_name: string | null;
  scenario_id: string;
  scenario_title: string;
  admin_title: string;
  answers: string;
  display_answers: string;
  status: SubmissionStatus;
  admin_comment: string | null;
  admin_chat_id: number | null;
  admin_message_id: number | null;
  created_at: string;
  updated_at: string;
};

function parseJsonRecord(value: string): SubmissionAnswers {
  return JSON.parse(value) as SubmissionAnswers;
}

function rowToSubmission(row: SubmissionRow): Submission {
  return {
    id: row.id,
    userId: row.user_id,
    username: row.user_username,
    firstName: row.user_first_name,
    lastName: row.user_last_name,
    scenarioId: row.scenario_id,
    scenarioTitle: row.scenario_title,
    adminTitle: row.admin_title,
    answers: parseJsonRecord(row.answers),
    displayAnswers: parseJsonRecord(row.display_answers),
    status: row.status,
    adminComment: row.admin_comment,
    adminChatId: row.admin_chat_id,
    adminMessageId: row.admin_message_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SubmissionsRepo {
  constructor(private readonly db: DatabaseSync) {}

  create(input: CreateSubmissionInput): Submission {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO submissions (
          id, user_id, user_username, user_first_name, user_last_name,
          scenario_id, scenario_title, admin_title,
          answers, display_answers, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      )
      .run(
        input.id,
        input.userId,
        input.username ?? null,
        input.firstName ?? null,
        input.lastName ?? null,
        input.scenarioId,
        input.scenarioTitle,
        input.adminTitle,
        JSON.stringify(input.answers),
        JSON.stringify(input.displayAnswers),
        now,
        now,
      );

    return this.findByIdOrThrow(input.id);
  }

  findById(id: string): Submission | null {
    const row = this.db
      .prepare("SELECT * FROM submissions WHERE id = ?")
      .get(id) as SubmissionRow | undefined;
    return row ? rowToSubmission(row) : null;
  }

  findByIdOrThrow(id: string): Submission {
    const submission = this.findById(id);
    if (!submission) {
      throw new Error(`Заявка не найдена: ${id}`);
    }
    return submission;
  }

  listByUserId(userId: number, limit = 20): Submission[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM submissions
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT ?`,
      )
      .all(userId, limit) as SubmissionRow[];
    return rows.map(rowToSubmission);
  }

  listAll(params?: { status?: SubmissionStatus; limit?: number }): Submission[] {
    const limit = params?.limit ?? 20;
    const status = params?.status;

    const rows = status
      ? (this.db
          .prepare(
            `SELECT * FROM submissions
             WHERE status = ?
             ORDER BY created_at DESC
             LIMIT ?`,
          )
          .all(status, limit) as SubmissionRow[])
      : (this.db
          .prepare(
            `SELECT * FROM submissions
             ORDER BY created_at DESC
             LIMIT ?`,
          )
          .all(limit) as SubmissionRow[]);

    return rows.map(rowToSubmission);
  }

  setAdminMessage(id: string, chatId: number, messageId: number): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE submissions
         SET admin_chat_id = ?, admin_message_id = ?, updated_at = ?
         WHERE id = ?`,
      )
      .run(chatId, messageId, now, id);
  }

  updateStatus(
    id: string,
    status: SubmissionStatus,
    adminComment: string | null = null,
  ): Submission {
    const now = new Date().toISOString();
    const result = this.db
      .prepare(
        `UPDATE submissions
         SET status = ?, admin_comment = ?, updated_at = ?
         WHERE id = ? AND status = 'pending'`,
      )
      .run(status, adminComment, now, id);

    if (result.changes === 0) {
      const existing = this.findById(id);
      if (!existing) {
        throw new Error(`Заявка не найдена: ${id}`);
      }
      throw new Error(`Заявка уже обработана: ${id}`);
    }

    return this.findByIdOrThrow(id);
  }
}
