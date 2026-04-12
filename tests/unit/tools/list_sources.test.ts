import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { listSources } from '../../../src/tools/list_sources.js';
import type Database from 'better-sqlite3';

describe('list_sources', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('returns all 15 data sources', () => {
    const res = listSources(db, {});
    expect(res.sources.length).toBe(15);
  });

  it('each source has required fields', () => {
    const res = listSources(db, {});
    for (const s of res.sources) {
      expect(s.name).toBeTruthy();
      expect(s.authority).toBeTruthy();
      expect(s.official_url).toBeTruthy();
    }
  });

  it('includes per-item citation', () => {
    const res = listSources(db, {});
    expect(res.sources[0]!._citation).toBeDefined();
  });

  it('includes _meta', () => {
    const res = listSources(db, {});
    expect(res._meta.disclaimer).toBeDefined();
  });
});
