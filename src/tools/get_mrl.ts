import type Database from 'better-sqlite3';
import { z } from 'zod';
import type { Mrl } from '../types.js';
import { responseMeta, withCitation, escapeLike, type Citation } from '../meta-envelope.js';

export const GetMrlInput = z.object({
  substance: z.string(),
  commodity: z.string(),
  jurisdiction: z.enum(['US', 'Codex', 'EU']),
});

export function getMrl(
  db: Database.Database,
  raw: unknown,
): unknown {
  const input = GetMrlInput.parse(raw);

  // EU: link out to eu-pesticide-mcp
  if (input.jurisdiction === 'EU') {
    const citation: Citation = {
      canonical_ref: `${input.substance} / ${input.commodity} EU MRL`,
      display_text: `EU MRL for ${input.substance} on ${input.commodity} — see eu-pesticide-mcp`,
      source_url: 'https://food.ec.europa.eu/plants/pesticides/eu-pesticides-database_en',
      lookup: { tool: 'search_mrls', args: { query: input.substance } },
    };
    return {
      mrl: null,
      link_out: true,
      link_out_note: 'EU MRL data is maintained in eu-pesticide-mcp.',
      _citation: citation,
      ...responseMeta(),
    };
  }

  const source = input.jurisdiction === 'US' ? '40_CFR_180' : 'CODEX';
  const jurisdictionId = input.jurisdiction === 'US' ? 'US' : 'INTL';

  // Search by substance name (case-insensitive) and commodity name
  const mrl = db.prepare(`
    SELECT * FROM mrls
    WHERE source = ? AND jurisdiction_id = ?
      AND (substance_name LIKE ? COLLATE NOCASE OR substance_cas = ?)
      AND commodity_name LIKE ? COLLATE NOCASE
    LIMIT 1
  `).get(source, jurisdictionId, `%${escapeLike(input.substance)}%`, input.substance, `%${escapeLike(input.commodity)}%`) as Mrl | undefined;

  if (!mrl) {
    throw new Error(`No MRL found for ${input.substance} / ${input.commodity} in ${input.jurisdiction}`);
  }

  const citation: Citation = {
    canonical_ref: `${mrl.substance_name} / ${mrl.commodity_name} ${input.jurisdiction} MRL`,
    display_text: `${mrl.substance_name} on ${mrl.commodity_name}: ${mrl.mrl_mg_per_kg ?? mrl.mrl_text ?? 'N/A'} mg/kg (${input.jurisdiction})`,
    lookup: { tool: 'get_mrl', args: { substance: input.substance, commodity: input.commodity, jurisdiction: input.jurisdiction } },
  };

  return { ...withCitation({ mrl }, citation), ...responseMeta() };
}
