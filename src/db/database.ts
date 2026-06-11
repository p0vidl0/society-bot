import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

let db: DatabaseSync | undefined;

function ensureParentDir(filePath: string): void {
  mkdirSync(path.dirname(filePath), { recursive: true });
}

function initSchema(database: DatabaseSync): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      user_username TEXT,
      user_first_name TEXT,
      user_last_name TEXT,
      scenario_id TEXT NOT NULL,
      scenario_title TEXT NOT NULL,
      admin_title TEXT NOT NULL,
      answers TEXT NOT NULL,
      display_answers TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      admin_comment TEXT,
      admin_chat_id INTEGER,
      admin_message_id INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_submissions_user_created
      ON submissions (user_id, created_at DESC);
  `);
}

export function openDatabase(databasePath: string): DatabaseSync {
  if (db) {
    return db;
  }

  ensureParentDir(databasePath);
  db = new DatabaseSync(databasePath);
  db.exec("PRAGMA journal_mode = WAL;");
  initSchema(db);
  return db;
}

export function getDatabase(): DatabaseSync {
  if (!db) {
    throw new Error("База данных не инициализирована");
  }
  return db;
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = undefined;
  }
}
