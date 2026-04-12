import type Database from 'better-sqlite3';

export interface AnnexXviiEntry {
  entry_number: string;
  cas: string;
  name: string;
  restriction: string;
  effective_date: string;
}

export interface IngestAnnexXviiOptions {
  entries: AnnexXviiEntry[];
  source_url: string;
}

export function ingestEchaAnnexXvii(db: Database.Database, opts: IngestAnnexXviiOptions): void {
  const tx = db.transaction(() => {
    db.prepare("DELETE FROM substance_statuses WHERE list_name = 'Annex_XVII'").run();
    db.prepare("DELETE FROM annex_entries WHERE regulation_id = 'REACH' AND annex = 'XVII'").run();

    const insStatus = db.prepare(
      `INSERT INTO substance_statuses (cas, substance_name, list_name, regulation_id, entry_date, restriction, source_url)
       VALUES (?, ?, 'Annex_XVII', 'REACH', ?, ?, ?)`,
    );
    const insAnnex = db.prepare(
      `INSERT INTO annex_entries (regulation_id, annex, entry_number, title_en, body_en)
       VALUES ('REACH', 'XVII', ?, ?, ?)`,
    );

    for (const e of opts.entries) {
      insStatus.run(e.cas, e.name, e.effective_date, e.restriction, opts.source_url);
      insAnnex.run(e.entry_number, e.name, e.restriction);
    }
  });
  tx();
}
