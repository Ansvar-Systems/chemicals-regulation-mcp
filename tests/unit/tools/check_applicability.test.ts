import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { checkApplicability } from '../../../src/tools/check_applicability.js';
import type Database from 'better-sqlite3';

describe('check_applicability', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('returns results for EU jurisdiction', () => {
    const res = checkApplicability(db, { jurisdiction: 'EU' });
    expect(res.results.length).toBeGreaterThanOrEqual(3);
    const ids = res.results.map((r) => r.regulation_id);
    expect(ids).toContain('REACH');
    expect(ids).toContain('CLP');
  });

  it('flags RoHS for electrical products', () => {
    const res = checkApplicability(db, { product_type: 'electrical', jurisdiction: 'EU' });
    const rohs = res.results.find((r) => r.regulation_id === 'RoHS');
    expect(rohs?.reason).toContain('electrical');
  });

  it('flags ELV for vehicles', () => {
    const res = checkApplicability(db, { product_type: 'vehicle', jurisdiction: 'EU' });
    const elv = res.results.find((r) => r.regulation_id === 'ELV');
    expect(elv?.reason).toContain('vehicles');
  });

  it('detects substance listing via CAS', () => {
    // BPA (80-05-7) is in the SVHC list
    const res = checkApplicability(db, { substance: '80-05-7', jurisdiction: 'EU' });
    const reach = res.results.find((r) => r.regulation_id === 'REACH');
    expect(reach?.reason).toContain('SVHC');
  });

  it('includes per-item citation', () => {
    const res = checkApplicability(db, { jurisdiction: 'EU' });
    expect(res.results[0]!._citation).toBeDefined();
  });
});
