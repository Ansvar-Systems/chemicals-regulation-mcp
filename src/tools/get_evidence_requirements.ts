import type Database from 'better-sqlite3';
import { z } from 'zod';
import { isRegulationId } from '../types.js';
import { responseMeta, withCitation, type Citation } from '../meta-envelope.js';

export const GetEvidenceRequirementsInput = z.object({
  regulation: z.string(),
  topic: z.string(),
});

interface EvidenceRequirement {
  regulation_id: string;
  topic: string;
  summary: string;
  required_documents: string[];
  procedure: string;
  article_refs: string[];
}

export function getEvidenceRequirements(
  db: Database.Database,
  raw: unknown,
): unknown {
  const input = GetEvidenceRequirementsInput.parse(raw);
  if (!isRegulationId(input.regulation)) {
    throw new Error(`Unknown regulation: ${input.regulation}`);
  }

  const row = db
    .prepare('SELECT * FROM evidence_requirements WHERE regulation_id = ? AND topic = ? COLLATE NOCASE')
    .get(input.regulation, input.topic) as {
      regulation_id: string;
      topic: string;
      summary: string;
      required_documents: string;
      procedure: string;
      article_refs: string | null;
    } | undefined;

  if (!row) {
    throw new Error(`No evidence requirements found for ${input.regulation} / ${input.topic}`);
  }

  const result: EvidenceRequirement = {
    regulation_id: row.regulation_id,
    topic: row.topic,
    summary: row.summary,
    required_documents: JSON.parse(row.required_documents) as string[],
    procedure: row.procedure,
    article_refs: row.article_refs ? (JSON.parse(row.article_refs) as string[]) : [],
  };

  const citation: Citation = {
    canonical_ref: `${row.regulation_id} evidence: ${row.topic}`,
    display_text: `${row.regulation_id} — ${row.topic} evidence requirements`,
    lookup: { tool: 'get_evidence_requirements', args: { regulation: row.regulation_id, topic: row.topic } },
  };

  return { ...withCitation({ requirement: result }, citation), ...responseMeta() };
}
