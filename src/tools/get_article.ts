import type Database from 'better-sqlite3';
import { z } from 'zod';
import type { Article, Regulation } from '../types.js';
import { isRegulationId } from '../types.js';
import { responseMeta, withCitation, type Citation } from '../meta-envelope.js';
import { citeArticle } from '../lib/citation.js';

export const GetArticleInput = z.object({
  regulation: z.string(),
  article: z.string(),
});

export function getArticle(
  db: Database.Database,
  raw: unknown,
): { article: Article; _citation: Citation; _meta: ReturnType<typeof responseMeta>['_meta'] } {
  const input = GetArticleInput.parse(raw);
  if (!isRegulationId(input.regulation)) {
    throw new Error(`Unknown regulation: ${input.regulation}`);
  }
  const reg = db
    .prepare('SELECT * FROM regulations WHERE id = ?')
    .get(input.regulation) as Regulation | undefined;
  if (!reg) throw new Error(`Regulation not loaded: ${input.regulation}`);
  const article = db
    .prepare('SELECT * FROM articles WHERE regulation_id = ? AND article_number = ?')
    .get(input.regulation, input.article) as Article | undefined;
  if (!article) {
    throw new Error(`Article ${input.article} not found in ${input.regulation}`);
  }
  const citation = citeArticle(reg, article);
  return { ...withCitation({ article }, citation), ...responseMeta() };
}
