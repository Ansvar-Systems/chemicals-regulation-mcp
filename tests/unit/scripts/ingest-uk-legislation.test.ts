import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { ingestUkLegislation } from '../../../scripts/ingest-uk-legislation.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE = readFileSync(
  join(__dirname, '../../fixtures/uk-legislation-abbrev.xml'),
  'utf-8',
);

describe('ingestUkLegislation(UK_REACH)', () => {
  let db: Database.Database;
  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare("INSERT INTO jurisdictions (id, name, region) VALUES ('UK','United Kingdom','Europe')").run();
    ingestUkLegislation(db, {
      id: 'UK_REACH',
      xml: FIXTURE,
      source_url: 'https://www.legislation.gov.uk/uksi/2019/758',
      source_version: '2021-01-01',
    });
  });
  afterAll(() => db.close());

  it('inserts the UK_REACH regulation row', () => {
    expect(db.prepare("SELECT id FROM regulations WHERE id='UK_REACH'").get()).toBeDefined();
  });

  it('inserts articles from all parts + schedules', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM articles WHERE regulation_id='UK_REACH'")
      .get() as { n: number };
    expect(row.n).toBeGreaterThanOrEqual(5);
  });

  it('extracts UK REACH definitions', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM definitions WHERE regulation_id='UK_REACH'")
      .get() as { n: number };
    expect(row.n).toBeGreaterThanOrEqual(1);
  });

  it('records Part parent_path', () => {
    const row = db
      .prepare("SELECT parent_path FROM articles WHERE regulation_id='UK_REACH' AND article_number='3'")
      .get() as { parent_path: string };
    expect(row.parent_path).toContain('Part 2');
  });
});
