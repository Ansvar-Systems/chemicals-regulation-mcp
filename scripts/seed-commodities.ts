import type Database from 'better-sqlite3';

export interface CommodityEntry {
  code: string;
  name: string;
  parent_code?: string | null;
}

export interface SeedCommoditiesOptions {
  commodities: Record<string, CommodityEntry[]>;
}

export function seedCommodities(db: Database.Database, opts: SeedCommoditiesOptions): void {
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM commodities').run();

    const ins = db.prepare(
      'INSERT INTO commodities (code, name, jurisdiction_id, parent_code) VALUES (?, ?, ?, ?)',
    );

    for (const [jurisdictionId, entries] of Object.entries(opts.commodities)) {
      for (const e of entries) {
        ins.run(e.code, e.name, jurisdictionId, e.parent_code ?? null);
      }
    }
  });
  tx();
}
