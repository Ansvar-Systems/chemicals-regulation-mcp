import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { checkSubstanceStatus } from '../../../src/tools/check_substance_status.js';
import type Database from 'better-sqlite3';

describe('check_substance_status', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('returns SVHC entry for diarsenic trioxide', () => {
    const res = checkSubstanceStatus(db, { cas: '1327-53-3' });
    expect(res.status_summary).toBe('listed');
    expect(res.statuses.length).toBeGreaterThanOrEqual(1);
    expect(res.statuses[0]!.list_name).toBe('SVHC');
  });

  it('returns not_listed for unknown CAS', () => {
    const res = checkSubstanceStatus(db, { cas: '9999-99-9' });
    expect(res.status_summary).toBe('not_listed');
    expect(res.statuses).toHaveLength(0);
  });

  it('returns multiple list entries for DEHP', () => {
    const res = checkSubstanceStatus(db, { cas: '117-81-7' });
    expect(res.status_summary).toBe('listed');
    // DEHP is in both SVHC and Annex XIV
    expect(res.statuses.length).toBeGreaterThanOrEqual(2);
    const listNames = res.statuses.map((s) => s.list_name);
    expect(listNames).toContain('SVHC');
    expect(listNames).toContain('Annex_XIV');
  });

  it('includes citation', () => {
    const res = checkSubstanceStatus(db, { cas: '80-05-7' });
    expect(res._citation.display_text).toContain('Bisphenol A');
  });
});
