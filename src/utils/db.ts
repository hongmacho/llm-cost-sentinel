import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import os from 'os';
import fs from 'fs';

const DB_DIR = process.env['SENTINEL_DB_DIR'] ?? path.join(os.homedir(), '.llm-cost-sentinel');
const DB_PATH = path.join(DB_DIR, 'usage.db');

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    CREATE TABLE IF NOT EXISTS usage_entries (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      provider      TEXT    NOT NULL,
      model         TEXT    NOT NULL,
      input_tokens  INTEGER NOT NULL DEFAULT 0,
      output_tokens INTEGER NOT NULL DEFAULT 0,
      cost_usd      REAL    NOT NULL DEFAULT 0,
      project       TEXT    NOT NULL DEFAULT 'default',
      note          TEXT    NOT NULL DEFAULT '',
      created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS budget_rules (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      project    TEXT    NOT NULL,
      limit_usd  REAL    NOT NULL,
      period     TEXT    NOT NULL DEFAULT 'month',
      created_at TEXT    NOT NULL DEFAULT (datetime('now')),
      UNIQUE(project, period)
    );
  `);

  dbInstance = db;
  return db;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
