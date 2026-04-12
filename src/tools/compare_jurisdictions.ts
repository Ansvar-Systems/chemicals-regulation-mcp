import type Database from 'better-sqlite3';
import { z } from 'zod';
import type { SubstanceStatus } from '../types.js';
import { JURISDICTIONS } from '../types.js';
import { responseMeta, withCitationPerItem, type Citation } from '../meta-envelope.js';

export const CompareJurisdictionsInput = z.object({
  topic_or_substance: z.string(),
});

interface ComparisonRow {
  jurisdiction_id: string;
  regulation_id: string | null;
  status: string;
  summary: string;
}

export function compareJurisdictions(
  db: Database.Database,
  raw: unknown,
): { results: Array<ComparisonRow & { _citation: Citation }>; _meta: ReturnType<typeof responseMeta>['_meta'] } {
  const input = CompareJurisdictionsInput.parse(raw);
  const query = input.topic_or_substance;

  // Check if it looks like a CAS number (digits-digits-digit pattern)
  const isCas = /^\d+-\d+-\d+$/.test(query);

  const rows: ComparisonRow[] = [];

  if (isCas) {
    // Substance comparison: check each jurisdiction's substance lists
    for (const jid of JURISDICTIONS) {
      const statuses = db
        .prepare('SELECT * FROM substance_statuses ss JOIN regulations r ON ss.regulation_id = r.id WHERE ss.cas = ? AND r.jurisdiction_id = ?')
        .all(query, jid) as (SubstanceStatus & { jurisdiction_id: string })[];

      if (statuses.length > 0) {
        for (const s of statuses) {
          rows.push({
            jurisdiction_id: jid,
            regulation_id: s.regulation_id,
            status: s.list_name,
            summary: s.restriction ?? `Listed under ${s.list_name}`,
          });
        }
      } else {
        // Check if this jurisdiction has any regulation
        const hasRegs = db.prepare('SELECT COUNT(*) AS n FROM regulations WHERE jurisdiction_id = ?').get(jid) as { n: number };
        if (hasRegs.n > 0) {
          rows.push({
            jurisdiction_id: jid,
            regulation_id: null,
            status: 'not_listed',
            summary: `CAS ${query} not found in ${jid} substance lists`,
          });
        }
      }
    }
  } else {
    // Topic comparison: FTS search across each jurisdiction
    for (const jid of JURISDICTIONS) {
      try {
        const hit = db.prepare(`
          SELECT a.regulation_id, a.article_number, a.title_en,
                 snippet(articles_fts, 3, '', '', '...', 20) AS snippet
          FROM articles_fts
          JOIN articles a ON a.id = articles_fts.rowid
          JOIN regulations r ON r.id = a.regulation_id
          WHERE articles_fts MATCH ? AND r.jurisdiction_id = ?
          ORDER BY bm25(articles_fts) LIMIT 1
        `).get(query, jid) as { regulation_id: string; article_number: string; title_en: string | null; snippet: string } | undefined;

        if (hit) {
          rows.push({
            jurisdiction_id: jid,
            regulation_id: hit.regulation_id,
            status: 'found',
            summary: `${hit.regulation_id} Article ${hit.article_number}: ${hit.snippet}`,
          });
        }
      } catch {
        // FTS query may fail for certain inputs; skip
      }
    }
  }

  const results = withCitationPerItem(rows, (r) => ({
    canonical_ref: `${r.jurisdiction_id}: ${r.regulation_id ?? 'none'}`,
    display_text: `${r.jurisdiction_id} — ${r.status}`,
    lookup: r.regulation_id
      ? { tool: 'get_article', args: { regulation: r.regulation_id, article: '1' } as Record<string, string> }
      : { tool: 'list_regulations', args: { jurisdiction: r.jurisdiction_id } as Record<string, string> },
  }));

  return { results, ...responseMeta() };
}
