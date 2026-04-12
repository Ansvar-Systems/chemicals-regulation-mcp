import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { listCommodities } from '../../../src/tools/list_commodities.js';
import type Database from 'better-sqlite3';

describe('list_commodities', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('returns US commodities when filtered', () => {
    const res = listCommodities(db, { jurisdiction: 'US' });
    expect(res.commodities.length).toBe(12);
    for (const c of res.commodities) {
      expect(c.jurisdiction_id).toBe('US');
    }
  });

  it('returns INTL (Codex) commodities when filtered', () => {
    const res = listCommodities(db, { jurisdiction: 'INTL' });
    expect(res.commodities.length).toBe(12);
  });

  it('returns all commodities when no filter', () => {
    const res = listCommodities(db, {});
    expect(res.commodities.length).toBe(24);
  });

  it('includes per-item citation', () => {
    const res = listCommodities(db, { jurisdiction: 'US' });
    expect(res.commodities[0]?._citation).toBeDefined();
  });
});
