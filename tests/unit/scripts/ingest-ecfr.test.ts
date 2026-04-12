import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { ingestEcfr } from '../../../scripts/ingest-ecfr.js';
import type { EcfrDocument } from '../../../scripts/ingest-ecfr.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE: EcfrDocument = JSON.parse(
  readFileSync(join(__dirname, '../../fixtures/ecfr-tsca-abbrev.json'), 'utf-8'),
);

describe('ingestEcfr(TSCA)', () => {
  let db: Database.Database;
  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare("INSERT INTO jurisdictions (id, name, region) VALUES ('US','United States','North America')").run();
    ingestEcfr(db, {
      id: 'TSCA',
      ecfrDocument: FIXTURE,
      source_url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-R',
      source_version: '2026-04-11',
    });
  });
  afterAll(() => db.close());

  it('inserts the TSCA regulation row', () => {
    expect(db.prepare("SELECT id FROM regulations WHERE id='TSCA'").get()).toBeDefined();
  });

  it('inserts sections as articles with CFR-style numbering', () => {
    const row = db.prepare(
      "SELECT article_number FROM articles WHERE regulation_id='TSCA' AND article_number LIKE '720%'",
    ).get();
    expect(row).toBeDefined();
  });

  it('inserts all 6 sections from the fixture', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM articles WHERE regulation_id='TSCA'")
      .get() as { n: number };
    expect(row.n).toBe(6);
  });

  it('sets parent_path to CFR part reference', () => {
    const row = db
      .prepare("SELECT parent_path FROM articles WHERE regulation_id='TSCA' AND article_number='720.22'")
      .get() as { parent_path: string };
    expect(row.parent_path).toBe('40 CFR Part 720');
  });

  it('extracts definitions from definition sections', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM definitions WHERE regulation_id='TSCA'")
      .get() as { n: number };
    expect(row.n).toBeGreaterThanOrEqual(2);
  });
});
