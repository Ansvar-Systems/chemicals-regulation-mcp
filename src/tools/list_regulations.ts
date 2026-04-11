import type Database from 'better-sqlite3';
import { z } from 'zod';
import type { Regulation } from '../types.js';
import { isJurisdictionId } from '../types.js';
import { responseMeta, withCitationPerItem, type Citation } from '../meta-envelope.js';
import { citeRegulation } from '../lib/citation.js';

export const ListRegulationsInput = z.object({
  jurisdiction: z.string().optional(),
});

export function listRegulations(
  db: Database.Database,
  raw: unknown,
): { regulations: Array<Regulation & { _citation: Citation }>; _meta: ReturnType<typeof responseMeta>['_meta'] } {
  const input = ListRegulationsInput.parse(raw);
  let rows: Regulation[];
  if (input.jurisdiction) {
    if (!isJurisdictionId(input.jurisdiction)) {
      throw new Error(`Unknown jurisdiction: ${input.jurisdiction}`);
    }
    rows = db
      .prepare('SELECT * FROM regulations WHERE jurisdiction_id = ? ORDER BY id')
      .all(input.jurisdiction) as Regulation[];
  } else {
    rows = db.prepare('SELECT * FROM regulations ORDER BY id').all() as Regulation[];
  }
  const regulations = withCitationPerItem(rows, citeRegulation);
  return { regulations, ...responseMeta() };
}
