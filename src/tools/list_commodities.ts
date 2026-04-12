import type Database from 'better-sqlite3';
import { z } from 'zod';
import { responseMeta, withCitationPerItem, type Citation } from '../meta-envelope.js';

export const ListCommoditiesInput = z.object({
  jurisdiction: z.string().optional(),
});

interface CommodityRow {
  code: string;
  name: string;
  jurisdiction_id: string;
  parent_code: string | null;
}

export function listCommodities(
  db: Database.Database,
  raw: unknown,
): { commodities: Array<CommodityRow & { _citation: Citation }>; _meta: ReturnType<typeof responseMeta>['_meta'] } {
  const input = ListCommoditiesInput.parse(raw);

  let sql = 'SELECT * FROM commodities';
  const params: unknown[] = [];
  if (input.jurisdiction) {
    sql += ' WHERE jurisdiction_id = ?';
    params.push(input.jurisdiction);
  }
  sql += ' ORDER BY jurisdiction_id, code';

  const rows = db.prepare(sql).all(...params) as CommodityRow[];

  const commodities = withCitationPerItem(rows, (r) => ({
    canonical_ref: `${r.jurisdiction_id} commodity ${r.code}`,
    display_text: `${r.name} (${r.code}, ${r.jurisdiction_id})`,
    lookup: { tool: 'list_commodities', args: { jurisdiction: r.jurisdiction_id } },
  }));

  return { commodities, ...responseMeta() };
}
