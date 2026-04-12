import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { getRegulationGuide } from '../../../src/tools/get_regulation_guide.js';
import type Database from 'better-sqlite3';

describe('get_regulation_guide', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('returns REACH guide in quick mode (default)', () => {
    const res = getRegulationGuide(db, { regulation: 'REACH' }) as {
      regulation: string;
      guide_available: boolean;
      pitfalls: unknown[];
      detail_level: string;
    };
    expect(res.guide_available).toBe(true);
    expect(res.regulation).toBe('REACH');
    expect(res.detail_level).toBe('quick');
    expect(res.pitfalls).toHaveLength(3); // Quick mode truncates to 3
  });

  it('returns REACH guide in full mode with key_articles', () => {
    const res = getRegulationGuide(db, { regulation: 'REACH', detail_level: 'full' }) as {
      guide_available: boolean;
      key_articles: unknown[];
      pitfalls: unknown[];
      detail_level: string;
    };
    expect(res.guide_available).toBe(true);
    expect(res.detail_level).toBe('full');
    expect(res.key_articles).toBeDefined();
    expect(res.pitfalls.length).toBeGreaterThanOrEqual(3);
  });

  it('returns fallback for unknown regulation', () => {
    const res = getRegulationGuide(db, { regulation: 'UNKNOWN' }) as {
      guide_available: boolean;
      fallback: { suggested_tools: string[] };
    };
    expect(res.guide_available).toBe(false);
    expect(res.fallback.suggested_tools).toContain('list_regulations');
  });

  it('defaults to quick mode', () => {
    const res = getRegulationGuide(db, { regulation: 'CLP' }) as { detail_level: string };
    expect(res.detail_level).toBe('quick');
  });

  it('includes _meta', () => {
    const res = getRegulationGuide(db, { regulation: 'REACH' }) as { _meta: { disclaimer: string } };
    expect(res._meta.disclaimer).toBeDefined();
  });
});
