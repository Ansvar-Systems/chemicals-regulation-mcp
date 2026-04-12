import type Database from 'better-sqlite3';
import * as cheerio from 'cheerio';
import { REGULATIONS_MANIFEST } from './regulations-manifest.js';
import type { RegulationId } from '../src/types.js';

export interface IngestKReachOptions {
  id: RegulationId;
  html: string;
  source_url: string;
  source_version: string;
}

interface ParsedArticle {
  article_number: string;
  title_en: string | null;
  body_en: string;
  parent_path: string | null;
}

interface ParsedDefinition {
  term: string;
  definition_en: string;
}

function parseKReachHtml(html: string): { articles: ParsedArticle[]; definitions: ParsedDefinition[] } {
  const $ = cheerio.load(html);
  const articles: ParsedArticle[] = [];
  const definitions: ParsedDefinition[] = [];
  let currentChapter: string | null = null;

  // Walk through chapter headings and article elements in order
  $('h2.chapter-title, h3.article-title').each((_, el) => {
    const $el = $(el);
    if ($el.is('h2.chapter-title')) {
      currentChapter = $el.text().trim();
      return;
    }

    // Parse article heading: "Article 10 (Registration of Chemical Substances)"
    const headingText = $el.text().trim();
    const m = headingText.match(/^Article\s+(\d+)\s*(?:\(([^)]+)\))?/i);
    if (!m) return;

    const articleNumber = m[1] ?? '';
    const articleTitle = m[2]?.trim() ?? null;
    const bodyEl = $el.next('div.article-body');
    const bodyText = bodyEl.text().trim();

    articles.push({
      article_number: articleNumber,
      title_en: articleTitle,
      body_en: bodyText,
      parent_path: currentChapter,
    });

    // Extract definitions from definition articles
    if (articleTitle && /definition/i.test(articleTitle)) {
      const defRe = /"([^"]+)"\s*means\s+([^"]+?)(?=(?:"|$))/gi;
      let dm: RegExpExecArray | null;
      while ((dm = defRe.exec(bodyText)) !== null) {
        const term = (dm[1] ?? '').trim();
        const def = (dm[2] ?? '').trim().replace(/[.;]$/, '');
        if (term && def && def.length > 5) definitions.push({ term, definition_en: def });
      }
    }
  });

  return { articles, definitions };
}

export function ingestKReach(db: Database.Database, opts: IngestKReachOptions): void {
  const manifest = REGULATIONS_MANIFEST.find((m) => m.id === opts.id);
  if (!manifest || manifest.source !== 'KR_MOE') {
    throw new Error(`${opts.id} is not a KR_MOE source`);
  }

  const parsed = parseKReachHtml(opts.html);
  const now = new Date().toISOString();

  const tx = db.transaction(() => {
    db.prepare(
      `INSERT OR REPLACE INTO regulations
        (id, official_id, jurisdiction_id, title_en, summary_en, in_force_date, effective_date, source_url, source_version, last_refreshed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      manifest.id,
      manifest.official_id,
      manifest.jurisdiction_id,
      manifest.title_en,
      manifest.summary_en,
      manifest.in_force_date,
      manifest.effective_date,
      opts.source_url,
      opts.source_version,
      now,
    );

    db.prepare('DELETE FROM articles WHERE regulation_id = ?').run(opts.id);
    db.prepare('DELETE FROM definitions WHERE regulation_id = ?').run(opts.id);

    const insertArticle = db.prepare(
      `INSERT INTO articles (regulation_id, article_number, title_en, body_en, parent_path) VALUES (?, ?, ?, ?, ?)`,
    );
    for (const a of parsed.articles) {
      insertArticle.run(opts.id, a.article_number, a.title_en, a.body_en, a.parent_path);
    }

    const insertDefinition = db.prepare(
      `INSERT OR IGNORE INTO definitions (regulation_id, term, definition_en) VALUES (?, ?, ?)`,
    );
    for (const d of parsed.definitions) {
      insertDefinition.run(opts.id, d.term, d.definition_en);
    }
  });
  tx();
}
