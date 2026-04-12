import type Database from 'better-sqlite3';
import { z } from 'zod';
import type { SubstanceStatus } from '../types.js';
import { responseMeta, type Citation } from '../meta-envelope.js';

export const CheckSubstanceStatusInput = z.object({
  cas: z.string(),
  regulation: z.string().optional(),
});

interface SubstanceStatusResult {
  cas: string;
  substance_name: string;
  statuses: SubstanceStatus[];
  status_summary: 'listed' | 'not_listed';
  _citation: Citation;
  _meta: ReturnType<typeof responseMeta>['_meta'];
}

export function checkSubstanceStatus(
  db: Database.Database,
  raw: unknown,
): SubstanceStatusResult {
  const input = CheckSubstanceStatusInput.parse(raw);

  let sql = 'SELECT * FROM substance_statuses WHERE cas = ?';
  const params: unknown[] = [input.cas];

  if (input.regulation) {
    sql += ' AND regulation_id = ?';
    params.push(input.regulation);
  }
  sql += ' ORDER BY list_name';

  const statuses = db.prepare(sql).all(...params) as SubstanceStatus[];
  const name = statuses[0]?.substance_name ?? '';
  const summary = statuses.length > 0 ? 'listed' as const : 'not_listed' as const;

  const citation: Citation = {
    canonical_ref: `Substance ${input.cas}`,
    display_text: name ? `${name} (CAS ${input.cas})` : `CAS ${input.cas}`,
    lookup: { tool: 'check_substance_status', args: { cas: input.cas } },
  };

  return {
    cas: input.cas,
    substance_name: name,
    statuses,
    status_summary: summary,
    _citation: citation,
    ...responseMeta(),
  };
}
