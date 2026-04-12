import type Database from 'better-sqlite3';
import { z } from 'zod';
import type { Regulation, SubstanceStatus } from '../types.js';
import { responseMeta, withCitationPerItem, type Citation } from '../meta-envelope.js';

export const CheckApplicabilityInput = z.object({
  substance: z.string().optional(),
  product_type: z.string().optional(),
  activity: z.string().optional(),
  jurisdiction: z.string().optional(),
});

interface ApplicabilityRow {
  regulation_id: string;
  applies: boolean;
  reason: string;
}

export function checkApplicability(
  db: Database.Database,
  raw: unknown,
): { results: Array<ApplicabilityRow & { _citation: Citation }>; _meta: ReturnType<typeof responseMeta>['_meta'] } {
  const input = CheckApplicabilityInput.parse(raw);

  let sql = 'SELECT * FROM regulations';
  const params: unknown[] = [];
  if (input.jurisdiction) {
    sql += ' WHERE jurisdiction_id = ?';
    params.push(input.jurisdiction);
  }
  sql += ' ORDER BY id';

  const regulations = db.prepare(sql).all(...params) as Regulation[];

  // Substance statuses for the given CAS (if provided)
  let substanceStatuses: SubstanceStatus[] = [];
  if (input.substance) {
    substanceStatuses = db
      .prepare('SELECT * FROM substance_statuses WHERE cas = ?')
      .all(input.substance) as SubstanceStatus[];
  }

  const rows: ApplicabilityRow[] = regulations.map((reg) => {
    // Product type rules
    if (input.product_type === 'electrical' && reg.id === 'RoHS') {
      return { regulation_id: reg.id, applies: true, reason: 'RoHS applies to electrical/electronic equipment' };
    }
    if (input.product_type === 'vehicle' && reg.id === 'ELV') {
      return { regulation_id: reg.id, applies: true, reason: 'ELV applies to end-of-life vehicles' };
    }

    // Substance check
    if (input.substance) {
      const hit = substanceStatuses.find((s) => s.regulation_id === reg.id);
      if (hit) {
        return {
          regulation_id: reg.id,
          applies: true,
          reason: `Substance ${input.substance} listed under ${hit.list_name}: ${hit.restriction ?? 'see entry'}`,
        };
      }
    }

    // Default: within scope
    return {
      regulation_id: reg.id,
      applies: true,
      reason: `Within scope of ${reg.title_en}`,
    };
  });

  const results = withCitationPerItem(rows, (r) => ({
    canonical_ref: r.regulation_id,
    display_text: `${r.regulation_id} applicability`,
    lookup: { tool: 'get_regulation_guide', args: { regulation: r.regulation_id } },
  }));

  return { results, ...responseMeta() };
}
