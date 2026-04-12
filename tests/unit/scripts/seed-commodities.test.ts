import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { seedCommodities } from '../../../scripts/seed-commodities.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const SEED = JSON.parse(
  readFileSync(join(__dirname, '../../../data/commodities-seed.json'), 'utf-8'),
);

describe('seedCommodities', () => {
  let db: Database.Database;
  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare("INSERT INTO jurisdictions (id, name, region) VALUES ('US','United States','North America')").run();
    db.prepare("INSERT INTO jurisdictions (id, name, region) VALUES ('INTL','International / Global','Global')").run();
    seedCommodities(db, { commodities: SEED });
  });
  afterAll(() => db.close());

  it('inserts US commodity codes', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM commodities WHERE jurisdiction_id='US'")
      .get() as { n: number };
    expect(row.n).toBe(12);
  });

  it('inserts INTL (Codex) commodity codes', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM commodities WHERE jurisdiction_id='INTL'")
      .get() as { n: number };
    expect(row.n).toBe(12);
  });

  it('records parent_code for hierarchical commodities', () => {
    const row = db
      .prepare("SELECT parent_code FROM commodities WHERE code='orange' AND jurisdiction_id='US'")
      .get() as { parent_code: string | null };
    expect(row.parent_code).toBe('citrus');
  });

  it('Codex hierarchical codes work', () => {
    const row = db
      .prepare("SELECT parent_code FROM commodities WHERE code='FC0203' AND jurisdiction_id='INTL'")
      .get() as { parent_code: string | null };
    expect(row.parent_code).toBe('FC0004');
  });
});
