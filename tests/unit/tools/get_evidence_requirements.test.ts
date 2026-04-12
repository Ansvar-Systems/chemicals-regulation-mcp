import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb } from '../../helpers/test-db.js';
import { getEvidenceRequirements } from '../../../src/tools/get_evidence_requirements.js';
import type Database from 'better-sqlite3';

describe('get_evidence_requirements', () => {
  let db: Database.Database;
  beforeAll(() => { db = createTestDb(); });
  afterAll(() => db.close());

  it('returns REACH registration dossier requirements', () => {
    const res = getEvidenceRequirements(db, { regulation: 'REACH', topic: 'registration dossier' }) as {
      requirement: { required_documents: string[]; procedure: string; article_refs: string[] };
    };
    expect(res.requirement.required_documents).toContain('IUCLID dossier');
    expect(res.requirement.article_refs).toContain('5');
  });

  it('returns TSCA PMN requirements', () => {
    const res = getEvidenceRequirements(db, { regulation: 'TSCA', topic: 'PMN' }) as {
      requirement: { required_documents: string[]; procedure: string };
    };
    expect(res.requirement.required_documents.length).toBeGreaterThanOrEqual(3);
    expect(res.requirement.procedure).toContain('CDX');
  });

  it('throws for unknown topic', () => {
    expect(() => getEvidenceRequirements(db, { regulation: 'REACH', topic: 'nonexistent' })).toThrow('No evidence requirements found');
  });

  it('includes citation', () => {
    const res = getEvidenceRequirements(db, { regulation: 'REACH', topic: 'authorisation application' }) as {
      _citation: { canonical_ref: string };
    };
    expect(res._citation.canonical_ref).toContain('authorisation');
  });
});
