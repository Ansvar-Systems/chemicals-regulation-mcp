import type Database from 'better-sqlite3';
import { z } from 'zod';
import type { Definition, Regulation } from '../types.js';
import { isRegulationId } from '../types.js';
import { responseMeta, withCitation, withCitationPerItem, type Citation } from '../meta-envelope.js';

export const GetDefinitionsInput = z.object({
  regulation: z.string(),
  term: z.string().optional(),
});

export function getDefinitions(
  db: Database.Database,
  raw: unknown,
): unknown {
  const input = GetDefinitionsInput.parse(raw);
  if (!isRegulationId(input.regulation)) {
    throw new Error(`Unknown regulation: ${input.regulation}`);
  }
  const reg = db.prepare('SELECT * FROM regulations WHERE id = ?').get(input.regulation) as Regulation | undefined;
  if (!reg) throw new Error(`Regulation not loaded: ${input.regulation}`);

  if (input.term) {
    const def = db
      .prepare('SELECT * FROM definitions WHERE regulation_id = ? AND term = ? COLLATE NOCASE')
      .get(input.regulation, input.term) as Definition | undefined;
    if (!def) throw new Error(`Definition for "${input.term}" not found in ${input.regulation}`);

    const citation: Citation = {
      canonical_ref: `${reg.id} definition: ${def.term}`,
      display_text: `${reg.id} — ${def.term}`,
      source_url: reg.source_url,
      lookup: { tool: 'get_definitions', args: { regulation: reg.id, term: def.term } },
    };
    return { ...withCitation({ definition: def }, citation), ...responseMeta() };
  }

  const defs = db
    .prepare('SELECT * FROM definitions WHERE regulation_id = ? ORDER BY term')
    .all(input.regulation) as Definition[];

  const definitions = withCitationPerItem(defs, (d) => ({
    canonical_ref: `${reg.id} definition: ${d.term}`,
    display_text: `${reg.id} — ${d.term}`,
    source_url: reg.source_url,
    lookup: { tool: 'get_definitions', args: { regulation: reg.id, term: d.term } },
  }));
  return { definitions, ...responseMeta() };
}
