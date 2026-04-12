import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { ingestEurLex } from '../../../scripts/ingest-eurlex.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE = readFileSync(
  join(__dirname, '../../fixtures/eurlex-elv-abbrev.xml'),
  'utf-8',
);

describe('ingestEurLex(ELV) — directive shape', () => {
  let db: Database.Database;
  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare("INSERT INTO jurisdictions (id, name, region) VALUES ('EU','European Union','Europe')").run();
    ingestEurLex(db, {
      id: 'ELV',
      xml: FIXTURE,
      source_url: 'https://eur-lex.europa.eu/eli/dir/2000/53',
      source_version: '2000-10-21',
    });
  });
  afterAll(() => db.close());

  it('inserts the ELV regulation row', () => {
    expect(db.prepare("SELECT id FROM regulations WHERE id='ELV'").get()).toBeDefined();
  });
  it('inserts 4 articles (2 body-level + 2 under title)', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM articles WHERE regulation_id='ELV'")
      .get() as { n: number };
    expect(row.n).toBe(4);
  });
  it('extracts ELV definitions', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM definitions WHERE regulation_id='ELV'")
      .get() as { n: number };
    expect(row.n).toBeGreaterThanOrEqual(1);
  });
  it('articles under <title> have parent_path set', () => {
    const row = db
      .prepare("SELECT parent_path FROM articles WHERE regulation_id='ELV' AND article_number='4'")
      .get() as { parent_path: string };
    expect(row.parent_path).toContain('Title I');
  });
  it('body-level articles have null parent_path', () => {
    const row = db
      .prepare("SELECT parent_path FROM articles WHERE regulation_id='ELV' AND article_number='1'")
      .get() as { parent_path: string | null };
    expect(row.parent_path).toBeNull();
  });
});
