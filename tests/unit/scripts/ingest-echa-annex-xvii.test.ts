import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { ingestEchaAnnexXvii } from '../../../scripts/ingest-echa-annex-xvii.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE = JSON.parse(
  readFileSync(join(__dirname, '../../fixtures/echa-annex-xvii-abbrev.json'), 'utf-8'),
);

describe('ingestEchaAnnexXvii', () => {
  let db: Database.Database;
  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare("INSERT INTO jurisdictions (id, name, region) VALUES ('EU','European Union','Europe')").run();
    db.prepare(
      `INSERT INTO regulations (id, official_id, jurisdiction_id, title_en, summary_en, in_force_date, effective_date, source_url, source_version, last_refreshed)
       VALUES ('REACH','Reg (EC) 1907/2006','EU','REACH','EU REACH',NULL,NULL,'https://eur-lex.europa.eu/eli/reg/2006/1907','2026-04-11','2026-04-11')`,
    ).run();
    ingestEchaAnnexXvii(db, { entries: FIXTURE.entries, source_url: FIXTURE.source_url });
  });
  afterAll(() => db.close());

  it('inserts 3 Annex_XVII substance_statuses rows', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM substance_statuses WHERE list_name='Annex_XVII'")
      .get() as { n: number };
    expect(row.n).toBe(3);
  });

  it('inserts 3 annex_entries with annex=XVII', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM annex_entries WHERE regulation_id='REACH' AND annex='XVII'")
      .get() as { n: number };
    expect(row.n).toBe(3);
  });

  it('stores restriction text in annex_entries body_en', () => {
    const row = db
      .prepare("SELECT body_en FROM annex_entries WHERE entry_number='27'")
      .get() as { body_en: string };
    expect(row.body_en).toContain('nickel release');
  });

  it('links substance to REACH regulation', () => {
    const row = db
      .prepare("SELECT regulation_id FROM substance_statuses WHERE cas='7439-92-1'")
      .get() as { regulation_id: string };
    expect(row.regulation_id).toBe('REACH');
  });
});
