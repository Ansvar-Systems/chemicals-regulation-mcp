import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { getMrl } from '../../../src/tools/get_mrl.js';
import type Database from 'better-sqlite3';

describe('get_mrl', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('returns Codex MRL for glyphosate wheat', () => {
    const res = getMrl(db, { substance: 'Glyphosate', commodity: 'Wheat', jurisdiction: 'Codex' }) as {
      mrl: { mrl_mg_per_kg: number };
    };
    expect(res.mrl.mrl_mg_per_kg).toBe(30);
  });

  it('returns EU link_out', () => {
    const res = getMrl(db, { substance: 'Glyphosate', commodity: 'Wheat', jurisdiction: 'EU' }) as {
      link_out: boolean;
      link_out_note: string;
    };
    expect(res.link_out).toBe(true);
    expect(res.link_out_note).toContain('eu-pesticide-mcp');
  });

  it('throws for unknown substance/commodity', () => {
    expect(() => getMrl(db, { substance: 'Unknown', commodity: 'Unknown', jurisdiction: 'Codex' })).toThrow('No MRL found');
  });

  it('includes citation', () => {
    const res = getMrl(db, { substance: 'Glyphosate', commodity: 'Wheat', jurisdiction: 'Codex' }) as {
      _citation: { canonical_ref: string };
    };
    expect(res._citation.canonical_ref).toContain('Glyphosate');
  });
});
