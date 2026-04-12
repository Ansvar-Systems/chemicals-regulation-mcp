import type Database from 'better-sqlite3';
import { XMLParser } from 'fast-xml-parser';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  parseAttributeValue: false,
});

export interface IngestCodexOptions {
  xml: string;
  source_url: string;
}

interface CodexMrlNode {
  pesticide: { '@_cas': string; '@_name': string };
  commodity: { '@_code': string; '@_name': string };
  value: { '@_unit'?: string; '#text'?: string } | string | number;
  effective_date?: string;
}

function normaliseArray<T>(x: T | T[] | undefined): T[] {
  if (x == null) return [];
  return Array.isArray(x) ? x : [x];
}

export function ingestCodexMrls(db: Database.Database, opts: IngestCodexOptions): void {
  const doc = xmlParser.parse(opts.xml) as Record<string, unknown>;
  const root = doc['codex-mrls'] as Record<string, unknown> | undefined;
  if (!root) return;

  const mrls = normaliseArray(root.mrl as CodexMrlNode | CodexMrlNode[]);

  const tx = db.transaction(() => {
    db.prepare("DELETE FROM mrls WHERE source = 'CODEX'").run();

    const ins = db.prepare(
      `INSERT OR REPLACE INTO mrls
        (substance_cas, substance_name, commodity_code, commodity_name,
         jurisdiction_id, mrl_mg_per_kg, mrl_text, effective_date, source, source_url)
       VALUES (?, ?, ?, ?, 'INTL', ?, ?, ?, 'CODEX', ?)`,
    );

    for (const m of mrls) {
      // value can be an object with #text or a raw number/string
      let valueText: string;
      if (typeof m.value === 'object' && m.value !== null && '#text' in m.value) {
        valueText = String(m.value['#text'] ?? '');
      } else {
        valueText = String(m.value ?? '');
      }

      const numeric = Number(valueText);

      ins.run(
        m.pesticide['@_cas'],
        m.pesticide['@_name'],
        m.commodity['@_code'],
        m.commodity['@_name'],
        Number.isFinite(numeric) ? numeric : null,
        `${valueText} mg/kg`,
        m.effective_date ?? null,
        opts.source_url,
      );
    }
  });
  tx();
}
