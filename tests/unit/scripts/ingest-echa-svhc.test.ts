import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { ingestEchaSvhc } from '../../../scripts/ingest-echa-svhc.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE = JSON.parse(
  readFileSync(join(__dirname, '../../fixtures/echa-svhc-abbrev.json'), 'utf-8'),
);

describe('ingestEchaSvhc', () => {
  let db: Database.Database;
  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare("INSERT INTO jurisdictions (id, name, region) VALUES ('EU','European Union','Europe')").run();
    db.prepare(
      `INSERT INTO regulations (id, official_id, jurisdiction_id, title_en, summary_en, in_force_date, effective_date, source_url, source_version, last_refreshed)
       VALUES ('REACH','Reg (EC) 1907/2006','EU','REACH','EU REACH',NULL,NULL,'https://eur-lex.europa.eu/eli/reg/2006/1907','2026-04-11','2026-04-11')`,
    ).run();
    ingestEchaSvhc(db, { entries: FIXTURE.entries, source_url: FIXTURE.source_url });
  });
  afterAll(() => db.close());

  it('inserts 3 SVHC rows', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM substance_statuses WHERE list_name='SVHC'")
      .get() as { n: number };
    expect(row.n).toBe(3);
  });

  it('links SVHC to REACH regulation', () => {
    const row = db
      .prepare("SELECT regulation_id FROM substance_statuses WHERE cas='80-05-7'")
      .get() as { regulation_id: string };
    expect(row.regulation_id).toBe('REACH');
  });

  it('stores reason for inclusion as restriction', () => {
    const row = db
      .prepare("SELECT restriction FROM substance_statuses WHERE cas='80-05-7'")
      .get() as { restriction: string };
    expect(row.restriction).toContain('endocrine disruptor');
  });

  it('stores entry date', () => {
    const row = db
      .prepare("SELECT entry_date FROM substance_statuses WHERE cas='117-81-7'")
      .get() as { entry_date: string };
    expect(row.entry_date).toBe('2008-10-28');
  });
});
