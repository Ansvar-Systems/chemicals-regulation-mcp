import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { ingestEchaAnnexXiv } from '../../../scripts/ingest-echa-annex-xiv.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE = JSON.parse(
  readFileSync(join(__dirname, '../../fixtures/echa-annex-xiv-abbrev.json'), 'utf-8'),
);

describe('ingestEchaAnnexXiv', () => {
  let db: Database.Database;
  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare("INSERT INTO jurisdictions (id, name, region) VALUES ('EU','European Union','Europe')").run();
    db.prepare(
      `INSERT INTO regulations (id, official_id, jurisdiction_id, title_en, summary_en, in_force_date, effective_date, source_url, source_version, last_refreshed)
       VALUES ('REACH','Reg (EC) 1907/2006','EU','REACH','EU REACH',NULL,NULL,'https://eur-lex.europa.eu/eli/reg/2006/1907','2026-04-11','2026-04-11')`,
    ).run();
    ingestEchaAnnexXiv(db, { entries: FIXTURE.entries, source_url: FIXTURE.source_url });
  });
  afterAll(() => db.close());

  it('inserts 3 Annex_XIV substance_statuses rows', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM substance_statuses WHERE list_name='Annex_XIV'")
      .get() as { n: number };
    expect(row.n).toBe(3);
  });

  it('inserts 3 annex_entries with annex=XIV', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM annex_entries WHERE regulation_id='REACH' AND annex='XIV'")
      .get() as { n: number };
    expect(row.n).toBe(3);
  });

  it('encodes sunset date in annex_entries body_en', () => {
    const row = db
      .prepare("SELECT body_en FROM annex_entries WHERE annex='XIV' AND entry_number='4'")
      .get() as { body_en: string };
    expect(row.body_en).toContain('Sunset date: 2015-02-21');
    expect(row.body_en).toContain('Latest application date: 2013-08-21');
  });

  it('stores exempted uses when present', () => {
    const row = db
      .prepare("SELECT body_en FROM annex_entries WHERE annex='XIV' AND entry_number='4'")
      .get() as { body_en: string };
    expect(row.body_en).toContain('medicinal products');
  });

  it('stores intrinsic property as restriction', () => {
    const row = db
      .prepare("SELECT restriction FROM substance_statuses WHERE cas='71-43-2'")
      .get() as { restriction: string };
    expect(row.restriction).toContain('Carcinogenic');
  });
});
