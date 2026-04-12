import type Database from 'better-sqlite3';
import { z } from 'zod';
import type { Mrl } from '../types.js';
import { responseMeta, withCitationPerItem, type Citation } from '../meta-envelope.js';

export const SearchMrlsInput = z.object({
  query: z.string().min(1, 'Query must not be empty'),
  jurisdiction: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(20),
});

export function searchMrls(
  db: Database.Database,
  raw: unknown,
): { results: Array<Mrl & { _citation: Citation }>; _meta: ReturnType<typeof responseMeta>['_meta'] } {
  const input = SearchMrlsInput.parse(raw);

  // Escape FTS5 special syntax
  const safeQuery = '"' + input.query.replace(/"/g, '""') + '"';

  let sql = `
    SELECT m.*
    FROM mrls_fts
    JOIN mrls m ON m.id = mrls_fts.rowid
    WHERE mrls_fts MATCH ?
  `;
  const params: unknown[] = [safeQuery];

  if (input.jurisdiction) {
    sql += ' AND m.jurisdiction_id = ?';
    params.push(input.jurisdiction);
  }

  sql += ' LIMIT ?';
  params.push(input.limit);

  const rows = db.prepare(sql).all(...params) as Mrl[];

  const results = withCitationPerItem(rows, (r) => ({
    canonical_ref: `${r.substance_name} / ${r.commodity_name} (${r.jurisdiction_id})`,
    display_text: `${r.substance_name} on ${r.commodity_name}: ${r.mrl_mg_per_kg ?? r.mrl_text ?? 'N/A'} mg/kg`,
    lookup: { tool: 'get_mrl', args: { substance: r.substance_name, commodity: r.commodity_name, jurisdiction: r.jurisdiction_id === 'INTL' ? 'Codex' : r.jurisdiction_id } },
  }));

  return { results, ...responseMeta() };
}
