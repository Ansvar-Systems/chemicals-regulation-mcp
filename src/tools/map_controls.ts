import type Database from 'better-sqlite3';
import { z } from 'zod';
import type { SubstanceStatus } from '../types.js';
import { responseMeta, withCitationPerItem, escapeLike, type Citation } from '../meta-envelope.js';

export const MapControlsInput = z.object({
  query: z.string(),
  framework_to: z.string().optional(),
});

interface ControlMapping {
  source_list: string;
  source_regulation: string;
  target_list: string | null;
  target_regulation: string | null;
  substance_name: string;
  cas: string;
  mapping_type: 'substance_cross_list' | 'no_mapping';
}

export function mapControls(
  db: Database.Database,
  raw: unknown,
): { mappings: Array<ControlMapping & { _citation: Citation }>; _meta: ReturnType<typeof responseMeta>['_meta'] } {
  const input = MapControlsInput.parse(raw);

  // Find the substance across all lists
  const isCas = /^\d+-\d+-\d+$/.test(input.query);
  let statuses: SubstanceStatus[];

  if (isCas) {
    statuses = db.prepare('SELECT * FROM substance_statuses WHERE cas = ?').all(input.query) as SubstanceStatus[];
  } else {
    statuses = db
      .prepare('SELECT * FROM substance_statuses WHERE substance_name LIKE ?')
      .all(`%${escapeLike(input.query)}%`) as SubstanceStatus[];
  }

  const mappings: ControlMapping[] = [];

  if (statuses.length === 0) {
    mappings.push({
      source_list: 'none',
      source_regulation: 'none',
      target_list: null,
      target_regulation: null,
      substance_name: input.query,
      cas: isCas ? input.query : '',
      mapping_type: 'no_mapping',
    });
  } else {
    // Cross-reference: for each status entry, check if the substance appears in other lists
    for (const s of statuses) {
      const otherLists = statuses.filter((o) => o.list_name !== s.list_name);
      for (const target of otherLists) {
        mappings.push({
          source_list: s.list_name,
          source_regulation: s.regulation_id,
          target_list: target.list_name,
          target_regulation: target.regulation_id,
          substance_name: s.substance_name,
          cas: s.cas,
          mapping_type: 'substance_cross_list',
        });
      }
      if (otherLists.length === 0) {
        mappings.push({
          source_list: s.list_name,
          source_regulation: s.regulation_id,
          target_list: null,
          target_regulation: null,
          substance_name: s.substance_name,
          cas: s.cas,
          mapping_type: 'substance_cross_list',
        });
      }
    }
  }

  // Deduplicate
  const seen = new Set<string>();
  const unique = mappings.filter((m) => {
    const key = `${m.source_list}:${m.target_list}:${m.cas}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const results = withCitationPerItem(unique, (m) => ({
    canonical_ref: `${m.cas} ${m.source_list} → ${m.target_list ?? 'none'}`,
    display_text: `${m.substance_name}: ${m.source_list} → ${m.target_list ?? 'no cross-listing'}`,
    lookup: { tool: 'check_substance_status', args: { cas: m.cas || input.query } },
  }));

  return { mappings: results, ...responseMeta() };
}
