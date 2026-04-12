import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { mapControls } from '../../../src/tools/map_controls.js';
import type Database from 'better-sqlite3';

describe('map_controls', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('maps DEHP across SVHC and Annex XIV', () => {
    const res = mapControls(db, { query: '117-81-7' });
    expect(res.mappings.length).toBeGreaterThanOrEqual(1);
    const crossList = res.mappings.find((m) => m.mapping_type === 'substance_cross_list' && m.target_list);
    expect(crossList).toBeDefined();
  });

  it('returns no_mapping for unknown CAS', () => {
    const res = mapControls(db, { query: '9999-99-9' });
    expect(res.mappings).toHaveLength(1);
    expect(res.mappings[0]!.mapping_type).toBe('no_mapping');
  });

  it('searches by substance name', () => {
    const res = mapControls(db, { query: 'Bisphenol' });
    expect(res.mappings.length).toBeGreaterThanOrEqual(1);
    expect(res.mappings[0]!.substance_name).toContain('Bisphenol');
  });

  it('includes per-item citation', () => {
    const res = mapControls(db, { query: '117-81-7' });
    expect(res.mappings[0]!._citation).toBeDefined();
  });
});
