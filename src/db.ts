import sqlite3 from "sqlite3";
import { open, Database } from "sqlite";

let db: Database | null = null;

export async function initDb(): Promise<Database> {
  if (db) return db;

  db = await open({
    filename: "./botdata.db",
    driver: sqlite3.Database
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS qa_memory (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      root_message_id TEXT NOT NULL,
      reply_message_id TEXT NOT NULL,
      user_question TEXT NOT NULL,
      answer_text TEXT NOT NULL,
      embedding TEXT NOT NULL,
      teams_message_link TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  await db.exec(`
    CREATE INDEX IF NOT EXISTS idx_qa_memory_team_channel_created
    ON qa_memory(team_id, channel_id, created_at DESC);
  `);

  return db;
}

export function getDb(): Database {
  if (!db) {
    throw new Error("Database not initialized. Call initDb() first.");
  }
  return db;
}