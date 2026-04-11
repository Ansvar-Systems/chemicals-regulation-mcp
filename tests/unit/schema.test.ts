import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../helpers/paths.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../scripts/schema.sql'), 'utf-8');

describe('schema', () => {
  let db: Database.Database;

  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
  });

  afterAll(() => db.close());

  const expectTable = (name: string) => {
    const row = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?")
      .get(name);
    expect(row, `table ${name} missing`).toBeDefined();
  };

  it('creates core tables', () => {
    [
      'regulations',
      'articles',
      'recitals',
      'definitions',
      'annex_entries',
      'substance_statuses',
      'mrls',
      'pesticide_actives',
      'commodities',
      'jurisdictions',
      'db_metadata',
    ].forEach(expectTable);
  });

  it('creates FTS5 virtual tables', () => {
    ['articles_fts', 'mrls_fts'].forEach(expectTable);
  });

  it('db_metadata seed is empty until populated by build-db', () => {
    const row = db.prepare('SELECT COUNT(*) AS n FROM db_metadata').get() as { n: number };
    expect(row.n).toBe(0);
  });
});
