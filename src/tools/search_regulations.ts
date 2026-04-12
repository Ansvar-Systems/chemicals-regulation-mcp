import type Database from 'better-sqlite3';
import { z } from 'zod';
import { responseMeta, withCitationPerItem, type Citation } from '../meta-envelope.js';

export const SearchRegulationsInput = z.object({
  query: z.string().min(1, 'Query must not be empty'),
  jurisdiction: z.string().optional(),
  regulation: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(20),
});

interface SearchResult {
  regulation_id: string;
  article_number: string;
  title_en: string | null;
  snippet: string;
  rank: number;
}

export function searchRegulations(
  db: Database.Database,
  raw: unknown,
): { results: Array<SearchResult & { _citation: Citation }>; _meta: ReturnType<typeof responseMeta>['_meta'] } {
  const input = SearchRegulationsInput.parse(raw);

  // Escape FTS5 special syntax by wrapping in double quotes (phrase search).
  // Internal double quotes are doubled per FTS5 escaping rules.
  const safeQuery = '"' + input.query.replace(/"/g, '""') + '"';

  let sql = `
    SELECT a.regulation_id, a.article_number, a.title_en,
           snippet(articles_fts, 3, '<b>', '</b>', '...', 32) AS snippet,
           bm25(articles_fts) AS rank
    FROM articles_fts
    JOIN articles a ON a.id = articles_fts.rowid
    WHERE articles_fts MATCH ?
  `;
  const params: unknown[] = [safeQuery];

  if (input.regulation) {
    sql += ' AND a.regulation_id = ?';
    params.push(input.regulation);
  }
  if (input.jurisdiction) {
    sql += ' AND a.regulation_id IN (SELECT id FROM regulations WHERE jurisdiction_id = ?)';
    params.push(input.jurisdiction);
  }

  sql += ' ORDER BY rank LIMIT ?';
  params.push(input.limit);

  const rows = db.prepare(sql).all(...params) as SearchResult[];
  const results = withCitationPerItem(rows, (r) => ({
    canonical_ref: `${r.regulation_id} Article ${r.article_number}`,
    display_text: `${r.regulation_id} Article ${r.article_number}${r.title_en ? ` — ${r.title_en}` : ''}`,
    lookup: { tool: 'get_article', args: { regulation: r.regulation_id, article: r.article_number } },
  }));
  return { results, ...responseMeta() };
}
