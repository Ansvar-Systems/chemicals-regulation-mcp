import Database from 'better-sqlite3';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export function openDatabase(path?: string): Database.Database {
  const dbPath = path ?? join(__dirname, '..', 'data', 'regulations.db');
  const db = new Database(dbPath, { readonly: false });
  db.pragma('journal_mode = DELETE');
  db.pragma('foreign_keys = ON');
  return db;
}

export function readMetadata(db: Database.Database, key: string): string | null {
  const row = db.prepare('SELECT value FROM db_metadata WHERE key = ?').get(key) as
    | { value: string }
    | undefined;
  return row?.value ?? null;
}
