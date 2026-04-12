import type Database from 'better-sqlite3';
import { parseAkomaNtoso } from '../src/lib/akoma-ntoso.js';
import { REGULATIONS_MANIFEST } from './regulations-manifest.js';
import type { RegulationId } from '../src/types.js';

export interface IngestEurLexOptions {
  id: RegulationId;
  xml: string;
  source_url: string;
  source_version: string;
}

export function ingestEurLex(db: Database.Database, opts: IngestEurLexOptions): void {
  const manifest = REGULATIONS_MANIFEST.find((m) => m.id === opts.id);
  if (!manifest) throw new Error(`No manifest entry for ${opts.id}`);
  if (manifest.source !== 'EUR_LEX') {
    throw new Error(`${opts.id} is not an EUR_LEX regulation (source=${manifest.source})`);
  }

  const parsed = parseAkomaNtoso(opts.xml);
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
    db.prepare('DELETE FROM recitals WHERE regulation_id = ?').run(opts.id);
    db.prepare('DELETE FROM definitions WHERE regulation_id = ?').run(opts.id);

    const insertArticle = db.prepare(
      `INSERT INTO articles (regulation_id, article_number, title_en, body_en, parent_path)
       VALUES (?, ?, ?, ?, ?)`,
    );
    for (const a of parsed.articles) {
      insertArticle.run(opts.id, a.article_number, a.title_en, a.body_en, a.parent_path);
    }

    const insertRecital = db.prepare(
      `INSERT INTO recitals (regulation_id, recital_number, body_en) VALUES (?, ?, ?)`,
    );
    for (const r of parsed.recitals) insertRecital.run(opts.id, r.recital_number, r.body_en);

    const insertDefinition = db.prepare(
      `INSERT OR IGNORE INTO definitions (regulation_id, term, definition_en) VALUES (?, ?, ?)`,
    );
    for (const d of parsed.definitions) insertDefinition.run(opts.id, d.term, d.definition_en);
  });

  tx();
}
