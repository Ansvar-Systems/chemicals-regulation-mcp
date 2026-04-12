import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { getDefinitions } from '../../../src/tools/get_definitions.js';
import type Database from 'better-sqlite3';

describe('get_definitions', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('returns all definitions for a regulation', () => {
    const res = getDefinitions(db, { regulation: 'CLP' }) as { definitions: unknown[] };
    expect(res.definitions.length).toBeGreaterThanOrEqual(2);
  });

  it('returns a single definition when term is provided', () => {
    const res = getDefinitions(db, { regulation: 'CLP', term: 'hazard class' }) as { definition: { term: string } };
    expect(res.definition.term).toBe('hazard class');
  });

  it('throws for unknown term', () => {
    expect(() => getDefinitions(db, { regulation: 'CLP', term: 'nonexistent' })).toThrow('not found');
  });
});
