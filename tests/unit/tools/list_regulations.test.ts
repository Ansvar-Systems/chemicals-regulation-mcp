import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { listRegulations } from '../../../src/tools/list_regulations.js';
import { ingestEurLex } from '../../../scripts/ingest-eurlex.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE = readFileSync(
  join(__dirname, '../../fixtures/eurlex-reach-abbrev.xml'),
  'utf-8',
);

describe('list_regulations', () => {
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

  it('returns REACH when no jurisdiction filter', () => {
    const res = listRegulations(db, {});
    expect(res.regulations).toHaveLength(1);
    expect(res.regulations[0]!.id).toBe('REACH');
  });

  it('attaches a per-item _citation', () => {
    const res = listRegulations(db, {});
    expect(res.regulations[0]!._citation.canonical_ref).toBe('REACH');
  });

  it('includes _meta envelope', () => {
    const res = listRegulations(db, {});
    expect(res._meta.disclaimer).toContain('not professional advice');
  });

  it('filters by jurisdiction', () => {
    expect(listRegulations(db, { jurisdiction: 'EU' }).regulations).toHaveLength(1);
    expect(listRegulations(db, { jurisdiction: 'US' }).regulations).toHaveLength(0);
  });
});
