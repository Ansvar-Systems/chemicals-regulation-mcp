import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { ingestUneceGhs } from '../../../scripts/ingest-unece-ghs.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE = readFileSync(
  join(__dirname, '../../fixtures/unece-ghs-abbrev.txt'),
  'utf-8',
);

describe('ingestUneceGhs', () => {
  let db: Database.Database;
  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare("INSERT INTO jurisdictions (id, name, region) VALUES ('INTL','International / Global','Global')").run();
    ingestUneceGhs(db, {
      text: FIXTURE,
      source_url: 'https://unece.org/transport/standards/transport/dangerous-goods/ghs-rev10-2023',
      source_version: '2023-01-01',
    });
  });
  afterAll(() => db.close());

  it('inserts the UNECE_GHS regulation row', () => {
    expect(db.prepare("SELECT id FROM regulations WHERE id='UNECE_GHS'").get()).toBeDefined();
  });

  it('inserts sections as articles with dotted numbering', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM articles WHERE regulation_id='UNECE_GHS'")
      .get() as { n: number };
    expect(row.n).toBeGreaterThanOrEqual(5);
  });

  it('sets parent_path with Part and Chapter', () => {
    const row = db
      .prepare("SELECT parent_path FROM articles WHERE regulation_id='UNECE_GHS' AND article_number='2.6.1'")
      .get() as { parent_path: string };
    expect(row.parent_path).toContain('Part 2');
    expect(row.parent_path).toContain('Chapter 2.6');
  });

  it('captures classification criteria body text', () => {
    const row = db
      .prepare("SELECT body_en FROM articles WHERE regulation_id='UNECE_GHS' AND article_number='2.6.2'")
      .get() as { body_en: string };
    expect(row.body_en).toContain('Category 1');
    expect(row.body_en.toLowerCase()).toContain('flash point');
  });
});
