import type Database from 'better-sqlite3';
import { ingestEcfr } from './ingest-ecfr.js';
import type { IngestEcfrOptions, EcfrDocument } from './ingest-ecfr.js';

export interface Ingest40Cfr180Options {
  ecfrDocument: EcfrDocument;
  source_url: string;
  source_version: string;
}

/**
 * Ingests 40 CFR Part 180 as both articles (via ingestEcfr) and MRL tolerance
 * rows parsed from the section body text.
 */
export function ingest40Cfr180(db: Database.Database, opts: Ingest40Cfr180Options): void {
  // First: store sections as articles using the standard eCFR pipeline
  const ecfrOpts: IngestEcfrOptions = {
    id: '40_CFR_180',
    ecfrDocument: opts.ecfrDocument,
    source_url: opts.source_url,
    source_version: opts.source_version,
  };
  ingestEcfr(db, ecfrOpts);

  // Second: parse MRL tolerance entries from section bodies
  const tx = db.transaction(() => {
    db.prepare("DELETE FROM mrls WHERE source = '40_CFR_180'").run();

    const insertMrl = db.prepare(
      `INSERT OR IGNORE INTO mrls
        (substance_cas, substance_name, commodity_code, commodity_name,
         jurisdiction_id, mrl_mg_per_kg, mrl_text, effective_date, source, source_url)
       VALUES (?, ?, ?, ?, 'US', ?, ?, ?, '40_CFR_180', ?)`,
    );

    for (const part of opts.ecfrDocument.parts) {
      for (const sec of part.sections) {
        // Only parse tolerance sections (heading contains "tolerances for residues")
        if (!/tolerances for residues/i.test(sec.heading)) continue;

        // Extract substance name from heading: "Glyphosate; tolerances for residues"
        const substanceMatch = sec.heading.match(/^([^;]+)/);
        const substanceName = substanceMatch?.[1]?.trim() ?? '';
        if (!substanceName) continue;

        // Parse commodity/ppm pairs from body: "Corn, grain 5.0 ppm"
        const ppmRe = /([A-Za-z][A-Za-z ,]+?)\s+([\d.]+)\s*ppm/g;
        let m: RegExpExecArray | null;
        while ((m = ppmRe.exec(sec.body)) !== null) {
          const commodity = (m[1] ?? '').trim();
          const ppm = parseFloat(m[2] ?? '0');
          if (commodity && !isNaN(ppm)) {
            // Compose a unique commodity_code from section + normalised commodity name
            const commodityCode = `${sec.section}:${commodity.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
            insertMrl.run(
              `CFR-${sec.section}`, // substance_cas sentinel — CAS not available in CFR text
              substanceName,
              commodityCode,
              commodity,
              ppm,
              `${commodity} ${ppm} ppm`,
              opts.source_version,
              opts.source_url,
            );
          }
        }
      }
    }
  });
  tx();
}
