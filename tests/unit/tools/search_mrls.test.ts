import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { searchMrls } from '../../../src/tools/search_mrls.js';
import type Database from 'better-sqlite3';

describe('search_mrls', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('finds MRLs matching substance name', () => {
    const res = searchMrls(db, { query: 'Glyphosate' });
    expect(res.results.length).toBeGreaterThanOrEqual(2);
  });

  it('filters by jurisdiction', () => {
    const res = searchMrls(db, { query: 'Glyphosate', jurisdiction: 'INTL' });
    for (const r of res.results) {
      expect(r.jurisdiction_id).toBe('INTL');
    }
  });

  it('rejects empty query', () => {
    expect(() => searchMrls(db, { query: '' })).toThrow();
  });

  it('includes per-item citation', () => {
    const res = searchMrls(db, { query: 'Glyphosate' });
    expect(res.results[0]?._citation).toBeDefined();
  });
});
