import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { getRecital } from '../../../src/tools/get_recital.js';
import type Database from 'better-sqlite3';

describe('get_recital', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('returns a recital with citation', () => {
    const res = getRecital(db, { regulation: 'REACH', recital: 1 });
    expect(res.recital.recital_number).toBe(1);
    expect(res._citation.canonical_ref).toContain('Recital 1');
    expect(res._meta.disclaimer).toBeDefined();
  });

  it('throws for unknown recital', () => {
    expect(() => getRecital(db, { regulation: 'REACH', recital: 999 })).toThrow('not found');
  });

  it('throws for unknown regulation', () => {
    expect(() => getRecital(db, { regulation: 'UNKNOWN', recital: 1 })).toThrow('Unknown regulation');
  });
});
