import type Database from 'better-sqlite3';
import { REGULATIONS_MANIFEST } from './regulations-manifest.js';
import type { RegulationId } from '../src/types.js';

export interface EcfrSection {
  section: string;
  heading: string;
  body: string;
}

export interface EcfrPart {
  part: string;
  subpart?: string;
  sections: EcfrSection[];
}

export interface EcfrDocument {
  title: number;
  chapter: string;
  subchapter?: string;
  parts: EcfrPart[];
}

export interface IngestEcfrOptions {
  id: RegulationId;
  ecfrDocument: EcfrDocument;
  source_url: string;
  source_version: string;
}

export function ingestEcfr(db: Database.Database, opts: IngestEcfrOptions): void {
  const manifest = REGULATIONS_MANIFEST.find((m) => m.id === opts.id);
  if (!manifest || manifest.source !== 'ECFR') {
    throw new Error(`${opts.id} is not an ECFR regulation`);
  }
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
      `INSERT INTO articles (regulation_id, article_number, title_en, body_en, parent_path)
       VALUES (?, ?, ?, ?, ?)`,
    );
    const insertDefinition = db.prepare(
      `INSERT OR IGNORE INTO definitions (regulation_id, term, definition_en) VALUES (?, ?, ?)`,
    );

    for (const part of opts.ecfrDocument.parts) {
      const partPath = `${opts.ecfrDocument.title} CFR Part ${part.part}`;
      for (const sec of part.sections) {
        insertArticle.run(opts.id, sec.section, sec.heading, sec.body, partPath);

        // Extract definitions from sections with "Definitions" heading
        if (/definition/i.test(sec.heading)) {
          const defs = parseEcfrDefinitions(sec.body);
          for (const d of defs) {
            insertDefinition.run(opts.id, d.term, d.definition);
          }
        }
      }
    }
  });
  tx();
}

function parseEcfrDefinitions(body: string): Array<{ term: string; definition: string }> {
  const out: Array<{ term: string; definition: string }> = [];
  const re = /"([^"]+)"\s*means\s+([^"]+?)(?=(?:"|$))/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    const term = (m[1] ?? '').trim();
    const def = (m[2] ?? '').trim().replace(/[.;]$/, '');
    if (term && def && def.length > 5) out.push({ term, definition: def });
  }
  return out;
}
