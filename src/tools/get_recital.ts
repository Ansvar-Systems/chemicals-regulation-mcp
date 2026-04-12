import type Database from 'better-sqlite3';
import { z } from 'zod';
import type { Recital, Regulation } from '../types.js';
import { isRegulationId } from '../types.js';
import { responseMeta, withCitation, type Citation } from '../meta-envelope.js';

export const GetRecitalInput = z.object({
  regulation: z.string(),
  recital: z.number(),
});

export function getRecital(
  db: Database.Database,
  raw: unknown,
): { recital: Recital; _citation: Citation; _meta: ReturnType<typeof responseMeta>['_meta'] } {
  const input = GetRecitalInput.parse(raw);
  if (!isRegulationId(input.regulation)) {
    throw new Error(`Unknown regulation: ${input.regulation}`);
  }
  const reg = db.prepare('SELECT * FROM regulations WHERE id = ?').get(input.regulation) as Regulation | undefined;
  if (!reg) throw new Error(`Regulation not loaded: ${input.regulation}`);

  const recital = db
    .prepare('SELECT * FROM recitals WHERE regulation_id = ? AND recital_number = ?')
    .get(input.regulation, input.recital) as Recital | undefined;
  if (!recital) {
    throw new Error(`Recital ${input.recital} not found in ${input.regulation}`);
  }

  const citation: Citation = {
    canonical_ref: `${reg.id} Recital ${recital.recital_number}`,
    display_text: `${reg.id} Recital (${recital.recital_number})`,
    source_url: reg.source_url,
    lookup: { tool: 'get_recital', args: { regulation: reg.id, recital: String(recital.recital_number) } },
  };
  return { ...withCitation({ recital }, citation), ...responseMeta() };
}
