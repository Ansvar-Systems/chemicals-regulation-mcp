import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { searchRegulations } from '../../../src/tools/search_regulations.js';
import type Database from 'better-sqlite3';

describe('search_regulations', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('finds articles matching a query', () => {
    const res = searchRegulations(db, { query: 'chemicals' });
    expect(res.results.length).toBeGreaterThanOrEqual(1);
    expect(res.results[0]!._citation).toBeDefined();
  });

  it('filters by jurisdiction', () => {
    const res = searchRegulations(db, { query: 'manufacture', jurisdiction: 'US' });
    for (const r of res.results) {
      expect(r.regulation_id).toBe('TSCA');
    }
  });

  it('rejects empty query', () => {
    expect(() => searchRegulations(db, { query: '' })).toThrow();
  });

  it('includes _meta envelope', () => {
    const res = searchRegulations(db, { query: 'chemicals' });
    expect(res._meta.disclaimer).toBeDefined();
  });
});
