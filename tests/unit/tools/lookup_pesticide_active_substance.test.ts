import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { lookupPesticideActiveSubstance } from '../../../src/tools/lookup_pesticide_active_substance.js';
import type Database from 'better-sqlite3';

describe('lookup_pesticide_active_substance', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('returns US + Codex + EU rows for glyphosate', () => {
    const res = lookupPesticideActiveSubstance(db, { name_or_cas: 'Glyphosate' });
    expect(res.results.length).toBeGreaterThanOrEqual(3);
    const jurisdictions = res.results.map((r) => r.jurisdiction_id);
    expect(jurisdictions).toContain('US');
    expect(jurisdictions).toContain('INTL');
    expect(jurisdictions).toContain('EU');
  });

  it('EU row is always a link_out', () => {
    const res = lookupPesticideActiveSubstance(db, { name_or_cas: '1071-83-6' });
    const eu = res.results.find((r) => r.jurisdiction_id === 'EU');
    expect(eu?.status).toBe('link_out');
    expect(eu?.link_out_note).toContain('eu-pesticide-mcp');
  });

  it('returns US approved status for glyphosate by CAS', () => {
    const res = lookupPesticideActiveSubstance(db, { name_or_cas: '1071-83-6' });
    const us = res.results.find((r) => r.jurisdiction_id === 'US');
    expect(us?.status).toBe('approved');
  });

  it('includes per-item citation', () => {
    const res = lookupPesticideActiveSubstance(db, { name_or_cas: 'Glyphosate' });
    for (const r of res.results) {
      expect(r._citation).toBeDefined();
    }
  });
});
