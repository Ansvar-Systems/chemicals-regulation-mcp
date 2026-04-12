import type Database from 'better-sqlite3';
import { z } from 'zod';
import type { PesticideActive } from '../types.js';
import { responseMeta, withCitationPerItem, escapeLike, type Citation } from '../meta-envelope.js';

export const LookupPesticideActiveSubstanceInput = z.object({
  name_or_cas: z.string(),
});

interface PesticideResult {
  jurisdiction_id: string;
  status: string;
  name: string;
  cas: string;
  source: string;
  link_out_note?: string;
}

export function lookupPesticideActiveSubstance(
  db: Database.Database,
  raw: unknown,
): { results: Array<PesticideResult & { _citation: Citation }>; _meta: ReturnType<typeof responseMeta>['_meta'] } {
  const input = LookupPesticideActiveSubstanceInput.parse(raw);
  const query = input.name_or_cas;
  const isCas = /^\d+-\d+-\d+$/.test(query);

  const rows: PesticideResult[] = [];

  // Query pesticide_actives table
  const actives = isCas
    ? db.prepare('SELECT * FROM pesticide_actives WHERE cas = ?').all(query) as PesticideActive[]
    : db.prepare('SELECT * FROM pesticide_actives WHERE name LIKE ? COLLATE NOCASE').all(`%${escapeLike(query)}%`) as PesticideActive[];

  for (const a of actives) {
    rows.push({
      jurisdiction_id: a.jurisdiction_id,
      status: a.approval_status,
      name: a.name,
      cas: a.cas,
      source: a.source,
    });
  }

  // Check MRL presence in Codex as an indicator of international status
  const mrlCheck = isCas
    ? db.prepare("SELECT DISTINCT substance_name FROM mrls WHERE substance_cas = ? AND source = 'CODEX' LIMIT 1").get(query) as { substance_name: string } | undefined
    : db.prepare("SELECT DISTINCT substance_name, substance_cas FROM mrls WHERE substance_name LIKE ? AND source = 'CODEX' LIMIT 1").get(`%${escapeLike(query)}%`) as { substance_name: string; substance_cas: string } | undefined;

  if (mrlCheck && !rows.some((r) => r.jurisdiction_id === 'INTL')) {
    rows.push({
      jurisdiction_id: 'INTL',
      status: 'approved',
      name: mrlCheck.substance_name,
      cas: isCas ? query : (mrlCheck as { substance_cas?: string }).substance_cas ?? '',
      source: 'CODEX',
    });
  }

  // Always emit EU link-out (EU pesticide data is in eu-pesticide-mcp)
  const substanceName = rows[0]?.name ?? query;
  rows.push({
    jurisdiction_id: 'EU',
    status: 'link_out',
    name: substanceName,
    cas: isCas ? query : (rows[0]?.cas ?? ''),
    source: 'EU_PPDB',
    link_out_note: 'EU pesticide data is maintained in eu-pesticide-mcp. Use search_active_substances on that server.',
  });

  const results = withCitationPerItem(rows, (r): Citation => {
    if (r.jurisdiction_id === 'EU') {
      return {
        canonical_ref: `${r.name} EU status`,
        display_text: `${r.name} — EU (see eu-pesticide-mcp)`,
        source_url: 'https://food.ec.europa.eu/plants/pesticides/eu-pesticides-database_en',
        lookup: { tool: 'search_active_substances', args: { query: r.name } },
      };
    }
    return {
      canonical_ref: `${r.name} ${r.jurisdiction_id} status`,
      display_text: `${r.name} — ${r.jurisdiction_id} (${r.status})`,
      lookup: { tool: 'lookup_pesticide_active_substance', args: { name_or_cas: r.cas || r.name } },
    };
  });

  return { results, ...responseMeta() };
}
