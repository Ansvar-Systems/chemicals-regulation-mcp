import type Database from 'better-sqlite3';
import { z } from 'zod';
import type { Mrl } from '../types.js';
import { responseMeta, withCitationPerItem, escapeLike, type Citation } from '../meta-envelope.js';

export const CompareMrlsInput = z.object({
  substance: z.string(),
  commodity: z.string(),
});

interface MrlComparison {
  jurisdiction: string;
  mrl_mg_per_kg: number | null;
  mrl_text: string | null;
  source: string;
  link_out: boolean;
  link_out_note?: string;
}

export function compareMrls(
  db: Database.Database,
  raw: unknown,
): { results: Array<MrlComparison & { _citation: Citation }>; _meta: ReturnType<typeof responseMeta>['_meta'] } {
  const input = CompareMrlsInput.parse(raw);
  const rows: MrlComparison[] = [];

  // US (40 CFR 180)
  const usMrl = db.prepare(`
    SELECT * FROM mrls
    WHERE source = '40_CFR_180' AND jurisdiction_id = 'US'
      AND substance_name LIKE ? COLLATE NOCASE
      AND commodity_name LIKE ? COLLATE NOCASE
    LIMIT 1
  `).get(`%${escapeLike(input.substance)}%`, `%${escapeLike(input.commodity)}%`) as Mrl | undefined;

  if (usMrl) {
    rows.push({
      jurisdiction: 'US',
      mrl_mg_per_kg: usMrl.mrl_mg_per_kg,
      mrl_text: usMrl.mrl_text,
      source: '40_CFR_180',
      link_out: false,
    });
  }

  // Codex (INTL)
  const codexMrl = db.prepare(`
    SELECT * FROM mrls
    WHERE source = 'CODEX' AND jurisdiction_id = 'INTL'
      AND substance_name LIKE ? COLLATE NOCASE
      AND commodity_name LIKE ? COLLATE NOCASE
    LIMIT 1
  `).get(`%${escapeLike(input.substance)}%`, `%${escapeLike(input.commodity)}%`) as Mrl | undefined;

  if (codexMrl) {
    rows.push({
      jurisdiction: 'INTL',
      mrl_mg_per_kg: codexMrl.mrl_mg_per_kg,
      mrl_text: codexMrl.mrl_text,
      source: 'CODEX',
      link_out: false,
    });
  }

  // EU: always link out
  rows.push({
    jurisdiction: 'EU',
    mrl_mg_per_kg: null,
    mrl_text: null,
    source: 'EU_PPDB',
    link_out: true,
    link_out_note: 'EU MRL data is maintained in eu-pesticide-mcp.',
  });

  const results = withCitationPerItem(rows, (r): Citation => {
    if (r.link_out) {
      return {
        canonical_ref: `${input.substance} EU MRL`,
        display_text: `${input.substance} / ${input.commodity} — EU (see eu-pesticide-mcp)`,
        source_url: 'https://food.ec.europa.eu/plants/pesticides/eu-pesticides-database_en',
        lookup: { tool: 'search_mrls', args: { query: input.substance } },
      };
    }
    return {
      canonical_ref: `${input.substance} ${r.jurisdiction} MRL`,
      display_text: `${input.substance} / ${input.commodity}: ${r.mrl_mg_per_kg ?? 'N/A'} mg/kg (${r.jurisdiction})`,
      lookup: { tool: 'get_mrl', args: { substance: input.substance, commodity: input.commodity, jurisdiction: r.jurisdiction === 'INTL' ? 'Codex' : r.jurisdiction } },
    };
  });

  return { results, ...responseMeta() };
}
