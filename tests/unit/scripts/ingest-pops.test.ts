import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { ingestEurLex } from '../../../scripts/ingest-eurlex.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE = readFileSync(
  join(__dirname, '../../fixtures/eurlex-pops-abbrev.xml'),
  'utf-8',
);

describe('ingestEurLex(POPs)', () => {
  let db: Database.Database;
  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare("INSERT INTO jurisdictions (id, name, region) VALUES ('EU','European Union','Europe')").run();
    ingestEurLex(db, {
      id: 'POPs',
      xml: FIXTURE,
      source_url: 'https://eur-lex.europa.eu/eli/reg/2019/1021',
      source_version: '2019-07-15',
    });
  });
  afterAll(() => db.close());

  it('inserts the POPs regulation row', () => {
    expect(db.prepare("SELECT id FROM regulations WHERE id='POPs'").get()).toBeDefined();
  });
  it('inserts 3 articles', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM articles WHERE regulation_id='POPs'")
      .get() as { n: number };
    expect(row.n).toBe(3);
  });
  it('extracts POPs definitions', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM definitions WHERE regulation_id='POPs'")
      .get() as { n: number };
    expect(row.n).toBeGreaterThanOrEqual(2);
  });
  it('records parent chapter path containing Chapter II', () => {
    const row = db
      .prepare("SELECT parent_path FROM articles WHERE regulation_id='POPs' AND article_number='3'")
      .get() as { parent_path: string };
    expect(row.parent_path).toContain('Chapter II');
  });
});
