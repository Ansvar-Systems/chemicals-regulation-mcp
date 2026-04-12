import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { ingestEurLex } from '../../../scripts/ingest-eurlex.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE = readFileSync(
  join(__dirname, '../../fixtures/eurlex-reach-abbrev.xml'),
  'utf-8',
);

describe('ingestEurLex', () => {
  let db: Database.Database;

  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare(
      "INSERT INTO jurisdictions (id, name, region) VALUES ('EU','European Union','Europe')",
    ).run();
    ingestEurLex(db, {
      id: 'REACH',
      xml: FIXTURE,
      source_url: 'https://eur-lex.europa.eu/eli/reg/2006/1907',
      source_version: 'test-2026-04-11',
    });
  });

  afterAll(() => db.close());

  it('inserts the regulation row', () => {
    const row = db.prepare("SELECT * FROM regulations WHERE id='REACH'").get();
    expect(row).toBeDefined();
  });

  it('inserts all articles', () => {
    const rows = db.prepare("SELECT * FROM articles WHERE regulation_id='REACH'").all();
    expect(rows.length).toBe(3);
  });

  it('inserts all recitals', () => {
    const rows = db.prepare("SELECT * FROM recitals WHERE regulation_id='REACH'").all();
    expect(rows.length).toBe(2);
  });

  it('inserts definitions', () => {
    const rows = db.prepare("SELECT * FROM definitions WHERE regulation_id='REACH'").all();
    expect(rows.length).toBeGreaterThanOrEqual(2);
  });

  it('populates FTS index', () => {
    const rows = db
      .prepare("SELECT article_number FROM articles_fts WHERE articles_fts MATCH 'Annex XIV'")
      .all();
    expect(rows.length).toBeGreaterThan(0);
  });

  it('is idempotent on re-ingestion', () => {
    const before = db
      .prepare("SELECT COUNT(*) AS n FROM articles WHERE regulation_id='REACH'")
      .get() as { n: number };
    ingestEurLex(db, {
      id: 'REACH',
      xml: FIXTURE,
      source_url: 'https://eur-lex.europa.eu/eli/reg/2006/1907',
      source_version: 'test-2026-04-11-v2',
    });
    const after = db
      .prepare("SELECT COUNT(*) AS n FROM articles WHERE regulation_id='REACH'")
      .get() as { n: number };
    expect(after.n).toBe(before.n);
    const recitalAfter = db
      .prepare("SELECT COUNT(*) AS n FROM recitals WHERE regulation_id='REACH'")
      .get() as { n: number };
    expect(recitalAfter.n).toBe(2);
  });

  it('throws on non-EUR_LEX regulation', () => {
    expect(() => {
      ingestEurLex(db, {
        id: 'TSCA',
        xml: FIXTURE,
        source_url: 'https://www.ecfr.gov/...',
        source_version: 'test',
      });
    }).toThrow(/is not an EUR_LEX regulation/);
  });
});
