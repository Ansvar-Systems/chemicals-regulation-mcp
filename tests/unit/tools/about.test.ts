import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { about } from '../../../src/tools/about.js';
import type Database from 'better-sqlite3';

describe('about', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('returns MCP identity', () => {
    const res = about(db, {}) as { mcp_name: string; version: string };
    expect(res.mcp_name).toBe('chemicals-regulation-mcp');
    expect(res.version).toBe('0.1.0');
  });

  it('lists regulations covered', () => {
    const res = about(db, {}) as { regulations_covered: string[]; regulations_count: number };
    expect(res.regulations_count).toBeGreaterThanOrEqual(6);
    expect(res.regulations_covered).toContain('REACH');
    expect(res.regulations_covered).toContain('TSCA');
  });

  it('lists jurisdictions', () => {
    const res = about(db, {}) as { jurisdictions: string[] };
    expect(res.jurisdictions).toContain('EU');
    expect(res.jurisdictions).toContain('US');
  });

  it('reports tool and source counts', () => {
    const res = about(db, {}) as { tools: number; data_sources: number };
    expect(res.tools).toBe(19);
    expect(res.data_sources).toBe(15);
  });

  it('includes _meta', () => {
    const res = about(db, {}) as { _meta: { disclaimer: string } };
    expect(res._meta.disclaimer).toBeDefined();
  });
});
