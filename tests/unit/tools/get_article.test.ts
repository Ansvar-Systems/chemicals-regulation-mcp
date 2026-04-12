import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { getArticle } from '../../../src/tools/get_article.js';
import { ingestEurLex } from '../../../scripts/ingest-eurlex.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE = readFileSync(
  join(__dirname, '../../fixtures/eurlex-reach-abbrev.xml'),
  'utf-8',
);

describe('get_article', () => {
  let db: Database.Database;

  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare(
      "INSERT INTO jurisdictions (id, name, region) VALUES ('EU','European Union','Europe')",
    ).run();
    ingestEurLex(db, {
      id: 'REACH',
      xml: FIXTURE,
      source_url: 'https://eur-lex.europa.eu/eli/reg/2006/1907',
      source_version: '2026-04-11',
    });
  });

  afterAll(() => db.close());

  it('returns Article 57 with title and body', () => {
    const res = getArticle(db, { regulation: 'REACH', article: '57' });
    expect(res.article.article_number).toBe('57');
    expect(res.article.title_en).toContain('Annex XIV');
    expect(res.article.body_en).toContain('CMR');
  });

  it('attaches top-level _citation (singleton)', () => {
    const res = getArticle(db, { regulation: 'REACH', article: '57' });
    expect(res._citation.canonical_ref).toBe('REACH Article 57');
    expect(res._citation.lookup.tool).toBe('get_article');
  });

  it('returns _meta with disclaimer', () => {
    const res = getArticle(db, { regulation: 'REACH', article: '57' });
    expect(res._meta.disclaimer).toContain('not professional advice');
  });

  it('throws on unknown regulation', () => {
    expect(() => getArticle(db, { regulation: 'NOPE', article: '1' })).toThrow();
  });

  it('throws on missing article', () => {
    expect(() => getArticle(db, { regulation: 'REACH', article: '9999' })).toThrow();
  });
});
