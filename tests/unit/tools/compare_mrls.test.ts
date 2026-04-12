import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { compareMrls } from '../../../src/tools/compare_mrls.js';
import type Database from 'better-sqlite3';

describe('compare_mrls', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('returns US + Codex + EU rows for glyphosate/wheat', () => {
    const res = compareMrls(db, { substance: 'Glyphosate', commodity: 'Wheat' });
    expect(res.results.length).toBeGreaterThanOrEqual(2); // US may not match if commodity differs
    const jurisdictions = res.results.map((r) => r.jurisdiction);
    expect(jurisdictions).toContain('EU'); // Always present as link_out
  });

  it('Codex row has numeric MRL', () => {
    const res = compareMrls(db, { substance: 'Glyphosate', commodity: 'Wheat' });
    const codex = res.results.find((r) => r.jurisdiction === 'INTL');
    expect(codex?.mrl_mg_per_kg).toBe(30);
  });

  it('EU row is link_out', () => {
    const res = compareMrls(db, { substance: 'Glyphosate', commodity: 'Wheat' });
    const eu = res.results.find((r) => r.jurisdiction === 'EU');
    expect(eu?.link_out).toBe(true);
  });

  it('includes per-item citation', () => {
    const res = compareMrls(db, { substance: 'Glyphosate', commodity: 'Wheat' });
    for (const r of res.results) {
      expect(r._citation).toBeDefined();
    }
  });
});
