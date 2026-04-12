import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { ingestCodexMrls } from '../../../scripts/ingest-codex-mrls.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE = readFileSync(
  join(__dirname, '../../fixtures/codex-mrl-abbrev.xml'),
  'utf-8',
);

describe('ingestCodexMrls', () => {
  let db: Database.Database;
  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare("INSERT INTO jurisdictions (id, name, region) VALUES ('INTL','International / Global','Global')").run();
    ingestCodexMrls(db, {
      xml: FIXTURE,
      source_url: 'https://www.fao.org/fao-who-codexalimentarius/codex-texts/dbs/pestres/en/',
    });
  });
  afterAll(() => db.close());

  it('inserts 3 MRL rows with INTL jurisdiction', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM mrls WHERE jurisdiction_id='INTL'")
      .get() as { n: number };
    expect(row.n).toBe(3);
  });

  it('populates FTS index for substance search', () => {
    const rows = db
      .prepare("SELECT rowid FROM mrls_fts WHERE mrls_fts MATCH 'Glyphosate'")
      .all();
    expect(rows.length).toBeGreaterThanOrEqual(2);
  });

  it('stores numeric mrl_mg_per_kg', () => {
    const row = db
      .prepare("SELECT mrl_mg_per_kg FROM mrls WHERE substance_cas='1071-83-6' AND commodity_code='GC0654'")
      .get() as { mrl_mg_per_kg: number };
    expect(row.mrl_mg_per_kg).toBe(30);
  });

  it('stores source as CODEX', () => {
    const row = db
      .prepare("SELECT source FROM mrls WHERE jurisdiction_id='INTL' LIMIT 1")
      .get() as { source: string };
    expect(row.source).toBe('CODEX');
  });
});
