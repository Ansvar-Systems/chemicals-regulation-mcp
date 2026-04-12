import type Database from 'better-sqlite3';

export interface PplsActive {
  cas: string;
  name: string;
  approval_status: 'approved' | 'not_approved' | 'under_review' | 'expired';
  approval_date: string | null;
  expiry_date?: string | null;
}

export interface IngestPplsOptions {
  actives: PplsActive[];
  source_url: string;
}

export function ingestEpaPpls(db: Database.Database, opts: IngestPplsOptions): void {
  const tx = db.transaction(() => {
    db.prepare("DELETE FROM pesticide_actives WHERE jurisdiction_id = 'US'").run();
    const ins = db.prepare(
      `INSERT INTO pesticide_actives (cas, name, jurisdiction_id, approval_status, approval_date, expiry_date, source, source_url)
       VALUES (?, ?, 'US', ?, ?, ?, 'EPA_PPLS', ?)`,
    );
    for (const a of opts.actives) {
      ins.run(a.cas, a.name, a.approval_status, a.approval_date ?? null, a.expiry_date ?? null, opts.source_url);
    }
  });
  tx();
}
