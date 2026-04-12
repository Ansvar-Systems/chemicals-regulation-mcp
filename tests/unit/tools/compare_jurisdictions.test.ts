import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { compareJurisdictions } from '../../../src/tools/compare_jurisdictions.js';
import type Database from 'better-sqlite3';

describe('compare_jurisdictions', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('compares substance across jurisdictions by CAS', () => {
    // BPA (80-05-7) is in SVHC (EU)
    const res = compareJurisdictions(db, { topic_or_substance: '80-05-7' });
    expect(res.results.length).toBeGreaterThanOrEqual(1);
    const eu = res.results.find((r) => r.jurisdiction_id === 'EU');
    expect(eu?.status).toBe('SVHC');
  });

  it('shows not_listed for unknown CAS', () => {
    const res = compareJurisdictions(db, { topic_or_substance: '9999-99-9' });
    const notListed = res.results.filter((r) => r.status === 'not_listed');
    expect(notListed.length).toBeGreaterThanOrEqual(1);
  });

  it('compares by topic via FTS', () => {
    const res = compareJurisdictions(db, { topic_or_substance: 'chemicals' });
    expect(res.results.length).toBeGreaterThanOrEqual(1);
    const found = res.results.find((r) => r.status === 'found');
    expect(found).toBeDefined();
  });

  it('includes per-item citation', () => {
    const res = compareJurisdictions(db, { topic_or_substance: '80-05-7' });
    expect(res.results[0]?._citation).toBeDefined();
  });
});
