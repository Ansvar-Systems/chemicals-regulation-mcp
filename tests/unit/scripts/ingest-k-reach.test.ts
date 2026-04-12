import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { ingestKReach } from '../../../scripts/ingest-k-reach.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE = readFileSync(
  join(__dirname, '../../fixtures/k-reach-abbrev.html'),
  'utf-8',
);

describe('ingestKReach(K_REACH)', () => {
  let db: Database.Database;
  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare("INSERT INTO jurisdictions (id, name, region) VALUES ('KR','Republic of Korea','Asia')").run();
    ingestKReach(db, {
      id: 'K_REACH',
      html: FIXTURE,
      source_url: 'https://www.me.go.kr/eng/web/board/list.do?menuId=21',
      source_version: '2015-01-01',
    });
  });
  afterAll(() => db.close());

  it('inserts the K_REACH regulation row', () => {
    expect(db.prepare("SELECT id FROM regulations WHERE id='K_REACH'").get()).toBeDefined();
  });

  it('inserts 4 articles from the fixture', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM articles WHERE regulation_id='K_REACH'")
      .get() as { n: number };
    expect(row.n).toBe(4);
  });

  it('extracts definitions from Article 2', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM definitions WHERE regulation_id='K_REACH'")
      .get() as { n: number };
    expect(row.n).toBeGreaterThanOrEqual(1);
  });

  it('sets chapter as parent_path', () => {
    const row = db
      .prepare("SELECT parent_path FROM articles WHERE regulation_id='K_REACH' AND article_number='10'")
      .get() as { parent_path: string };
    expect(row.parent_path).toContain('Chapter 2');
  });

  it('extracts article title from parenthesised heading', () => {
    const row = db
      .prepare("SELECT title_en FROM articles WHERE regulation_id='K_REACH' AND article_number='10'")
      .get() as { title_en: string };
    expect(row.title_en).toBe('Registration of Chemical Substances');
  });
});
