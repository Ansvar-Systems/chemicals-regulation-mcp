import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { checkDataFreshness } from '../../../src/tools/check_data_freshness.js';
import type Database from 'better-sqlite3';

describe('check_data_freshness', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('returns freshness entries for all ingested regulations', () => {
    const res = checkDataFreshness(db, {});
    expect(res.sources.length).toBeGreaterThanOrEqual(6);
  });

  it('entries include age_days and stale flag', () => {
    const res = checkDataFreshness(db, {});
    for (const s of res.sources) {
      expect(typeof s.age_days).toBe('number');
      expect(typeof s.stale).toBe('boolean');
    }
  });

  it('freshly built DB is not stale', () => {
    const res = checkDataFreshness(db, {});
    // All entries were just ingested so age should be 0
    expect(res.overall_stale).toBe(false);
  });

  it('includes _meta', () => {
    const res = checkDataFreshness(db, {});
    expect(res._meta.disclaimer).toBeDefined();
  });
});
