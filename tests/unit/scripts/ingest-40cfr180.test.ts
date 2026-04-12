import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { ingest40Cfr180 } from '../../../scripts/ingest-40cfr180.js';
import type { EcfrDocument } from '../../../scripts/ingest-ecfr.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE: EcfrDocument = JSON.parse(
  readFileSync(join(__dirname, '../../fixtures/ecfr-40cfr180-abbrev.json'), 'utf-8'),
);

describe('ingest40Cfr180', () => {
  let db: Database.Database;
  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare("INSERT INTO jurisdictions (id, name, region) VALUES ('US','United States','North America')").run();
    ingest40Cfr180(db, {
      ecfrDocument: FIXTURE,
      source_url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-E/part-180',
      source_version: '2026-04-11',
    });
  });
  afterAll(() => db.close());

  it('inserts the 40_CFR_180 regulation row', () => {
    expect(db.prepare("SELECT id FROM regulations WHERE id='40_CFR_180'").get()).toBeDefined();
  });

  it('inserts sections as articles', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM articles WHERE regulation_id='40_CFR_180'")
      .get() as { n: number };
    expect(row.n).toBe(4);
  });

  it('populates mrls table from tolerance sections', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM mrls WHERE source='40_CFR_180'")
      .get() as { n: number };
    expect(row.n).toBeGreaterThanOrEqual(3);
  });

  it('extracts glyphosate corn tolerance as 5.0 ppm', () => {
    const row = db
      .prepare("SELECT mrl_mg_per_kg FROM mrls WHERE substance_name='Glyphosate' AND commodity_name LIKE 'Corn%'")
      .get() as { mrl_mg_per_kg: number } | undefined;
    expect(row).toBeDefined();
    expect(row!.mrl_mg_per_kg).toBe(5.0);
  });

  it('sets jurisdiction_id to US', () => {
    const row = db
      .prepare("SELECT jurisdiction_id FROM mrls WHERE source='40_CFR_180' LIMIT 1")
      .get() as { jurisdiction_id: string };
    expect(row.jurisdiction_id).toBe('US');
  });
});
