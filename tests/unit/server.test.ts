import { describe, it, expect } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../helpers/paths.js';
import { buildServer } from '../../src/server.js';
import { ingestEurLex } from '../../scripts/ingest-eurlex.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../scripts/schema.sql'), 'utf-8');
const FIXTURE = readFileSync(
  join(__dirname, '../fixtures/eurlex-reach-abbrev.xml'),
  'utf-8',
);

describe('buildServer', () => {
  const db = new Database(':memory:');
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

  it('registers all 19 tools (10 general + 5 pesticide + 4 meta)', () => {
    const server = buildServer({ db });
    const names = server.listToolNames();
    expect(names).toHaveLength(19);
    // General
    expect(names).toContain('list_regulations');
    expect(names).toContain('check_applicability');
    expect(names).toContain('get_article');
    expect(names).toContain('get_recital');
    expect(names).toContain('get_definitions');
    expect(names).toContain('search_regulations');
    expect(names).toContain('check_substance_status');
    expect(names).toContain('compare_jurisdictions');
    expect(names).toContain('get_evidence_requirements');
    expect(names).toContain('map_controls');
    // Pesticide
    expect(names).toContain('lookup_pesticide_active_substance');
    expect(names).toContain('get_mrl');
    expect(names).toContain('compare_mrls');
    expect(names).toContain('search_mrls');
    expect(names).toContain('list_commodities');
    // Meta
    expect(names).toContain('list_sources');
    expect(names).toContain('check_data_freshness');
    expect(names).toContain('about');
    expect(names).toContain('get_regulation_guide');
  });

  it('dispatches list_regulations', async () => {
    const server = buildServer({ db });
    const res = (await server.callTool('list_regulations', {})) as {
      regulations: unknown[];
    };
    expect(res.regulations).toHaveLength(1);
  });

  it('dispatches get_article', async () => {
    const server = buildServer({ db });
    const res = (await server.callTool('get_article', { regulation: 'REACH', article: '57' })) as {
      article: { article_number: string };
    };
    expect(res.article.article_number).toBe('57');
  });
});
