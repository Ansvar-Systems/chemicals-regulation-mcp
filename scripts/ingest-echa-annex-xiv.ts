import type Database from 'better-sqlite3';

export interface AnnexXivEntry {
  entry_number: string;
  cas: string;
  name: string;
  sunset_date: string;
  latest_application_date: string;
  intrinsic_property: string;
  exempted_uses: string;
}

export interface IngestAnnexXivOptions {
  entries: AnnexXivEntry[];
  source_url: string;
}

export function ingestEchaAnnexXiv(db: Database.Database, opts: IngestAnnexXivOptions): void {
  const tx = db.transaction(() => {
    db.prepare("DELETE FROM substance_statuses WHERE list_name = 'Annex_XIV'").run();
    db.prepare("DELETE FROM annex_entries WHERE regulation_id = 'REACH' AND annex = 'XIV'").run();

    const insStatus = db.prepare(
      `INSERT INTO substance_statuses (cas, substance_name, list_name, regulation_id, entry_date, restriction, source_url)
       VALUES (?, ?, 'Annex_XIV', 'REACH', ?, ?, ?)`,
    );
    const insAnnex = db.prepare(
      `INSERT INTO annex_entries (regulation_id, annex, entry_number, title_en, body_en)
       VALUES ('REACH', 'XIV', ?, ?, ?)`,
    );

    for (const e of opts.entries) {
      // entry_date = latest_application_date (the actionable deadline)
      const restriction = [
        e.intrinsic_property,
        e.exempted_uses ? `Exempted uses: ${e.exempted_uses}` : '',
      ].filter(Boolean).join('. ');

      insStatus.run(e.cas, e.name, e.latest_application_date, restriction, opts.source_url);

      // Encode sunset/application dates in body_en since schema has no dedicated columns
      const body = [
        `Intrinsic property: ${e.intrinsic_property}`,
        `Sunset date: ${e.sunset_date}`,
        `Latest application date: ${e.latest_application_date}`,
        e.exempted_uses ? `Exempted uses: ${e.exempted_uses}` : '',
      ].filter(Boolean).join('. ') + '.';

      insAnnex.run(e.entry_number, e.name, body);
    }
  });
  tx();
}
