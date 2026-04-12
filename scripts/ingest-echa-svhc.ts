import type Database from 'better-sqlite3';

export interface SvhcEntry {
  cas: string;
  name: string;
  entry_date: string;
  reason_for_inclusion: string;
}

export interface IngestSvhcOptions {
  entries: SvhcEntry[];
  source_url: string;
}

export function ingestEchaSvhc(db: Database.Database, opts: IngestSvhcOptions): void {
  const tx = db.transaction(() => {
    db.prepare("DELETE FROM substance_statuses WHERE list_name = 'SVHC'").run();
    const ins = db.prepare(
      `INSERT INTO substance_statuses (cas, substance_name, list_name, regulation_id, entry_date, restriction, source_url)
       VALUES (?, ?, 'SVHC', 'REACH', ?, ?, ?)`,
    );
    for (const e of opts.entries) {
      ins.run(e.cas, e.name, e.entry_date, e.reason_for_inclusion, opts.source_url);
    }
  });
  tx();
}
