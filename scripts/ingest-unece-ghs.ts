import type Database from 'better-sqlite3';
import { REGULATIONS_MANIFEST } from './regulations-manifest.js';

export interface IngestUneceGhsOptions {
  text: string;
  source_url: string;
  source_version: string;
}

interface ParsedSection {
  section_number: string;
  heading: string;
  body: string;
  parent_path: string;
}

/**
 * Parses pre-extracted text from the UNECE GHS Purple Book.
 * The text follows a structure of:
 *   Part N — Title
 *   Chapter N.N — Title
 *   N.N.N Heading
 *   body text...
 */
function parseGhsText(text: string): ParsedSection[] {
  const sections: ParsedSection[] = [];
  let currentPart = '';
  let currentChapter = '';

  const lines = text.split(/\r?\n/);
  let i = 0;

  while (i < lines.length) {
    const line = lines[i]?.trim() ?? '';

    // Part heading: "Part 2 — Physical Hazards"
    const partMatch = line.match(/^Part\s+(\d+)\s*[—–-]\s*(.+)/i);
    if (partMatch) {
      currentPart = `Part ${partMatch[1]} — ${partMatch[2]?.trim()}`;
      i++;
      continue;
    }

    // Chapter heading: "Chapter 2.6 — Flammable Liquids"
    const chapterMatch = line.match(/^Chapter\s+([\d.]+)\s*[—–-]\s*(.+)/i);
    if (chapterMatch) {
      currentChapter = `Chapter ${chapterMatch[1]} — ${chapterMatch[2]?.trim()}`;
      i++;
      continue;
    }

    // Section heading: "2.6.1 Definitions"
    const sectionMatch = line.match(/^([\d.]+)\s+(.+)/);
    if (sectionMatch) {
      const sectionNum = sectionMatch[1] ?? '';
      const heading = sectionMatch[2]?.trim() ?? '';

      // Collect body lines until next section/chapter/part heading or end
      const bodyLines: string[] = [];
      i++;
      while (i < lines.length) {
        const next = lines[i]?.trim() ?? '';
        if (
          /^Part\s+\d+/i.test(next) ||
          /^Chapter\s+[\d.]+/i.test(next) ||
          /^[\d.]+\s+[A-Z]/.test(next)
        ) {
          break;
        }
        if (next) bodyLines.push(next);
        i++;
      }

      const parentPath = [currentPart, currentChapter].filter(Boolean).join(' — ');
      sections.push({
        section_number: sectionNum,
        heading,
        body: bodyLines.join('\n'),
        parent_path: parentPath,
      });
      continue;
    }

    i++;
  }

  return sections;
}

export function ingestUneceGhs(db: Database.Database, opts: IngestUneceGhsOptions): void {
  const manifest = REGULATIONS_MANIFEST.find((m) => m.id === 'UNECE_GHS');
  if (!manifest) throw new Error('No manifest entry for UNECE_GHS');

  const sections = parseGhsText(opts.text);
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

    db.prepare("DELETE FROM articles WHERE regulation_id = 'UNECE_GHS'").run();
    db.prepare("DELETE FROM definitions WHERE regulation_id = 'UNECE_GHS'").run();

    const insertArticle = db.prepare(
      `INSERT INTO articles (regulation_id, article_number, title_en, body_en, parent_path) VALUES (?, ?, ?, ?, ?)`,
    );
    const insertDefinition = db.prepare(
      `INSERT OR IGNORE INTO definitions (regulation_id, term, definition_en) VALUES (?, ?, ?)`,
    );

    for (const s of sections) {
      insertArticle.run('UNECE_GHS', s.section_number, s.heading, s.body, s.parent_path);

      // Extract definitions from Definition sections
      // GHS uses plain-text format: "A flammable liquid means ..." or "Skin corrosion is ..."
      if (/definition/i.test(s.heading)) {
        const re = /(?:^|(?:An?\s+))([A-Za-z][a-z ]+[a-z])\s+(?:means|refers to|is the production of|is)\s+(.+?)(?:\.|$)/gm;
        let m: RegExpExecArray | null;
        while ((m = re.exec(s.body)) !== null) {
          const term = (m[1] ?? '').trim();
          const def = (m[2] ?? '').trim();
          if (term && def && def.length > 10) {
            insertDefinition.run('UNECE_GHS', term, def);
          }
        }
      }
    }
  });
  tx();
}
