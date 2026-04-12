import type Database from 'better-sqlite3';
import { responseMeta } from '../meta-envelope.js';

interface FreshnessEntry {
  name: string;
  last_refreshed: string;
  expected_cadence: string;
  age_days: number;
  stale: boolean;
}

const CADENCE_DAYS: Record<string, number> = {
  daily: 1,
  weekly: 7,
  monthly: 30,
  quarterly: 90,
  annual: 365,
};

const SOURCE_CADENCES: Record<string, string> = {
  REACH: 'monthly', CLP: 'monthly', POPs: 'monthly', RoHS: 'monthly', ELV: 'monthly',
  TSCA: 'monthly', '40_CFR_180': 'monthly', UK_REACH: 'monthly', K_REACH: 'monthly',
  UNECE_GHS: 'annual',
  SVHC: 'monthly', Annex_XVII: 'monthly', Annex_XIV: 'monthly',
  EPA_PPLS: 'monthly', CODEX: 'quarterly',
};

export function checkDataFreshness(
  db: Database.Database,
  _raw: unknown,
): { sources: FreshnessEntry[]; overall_stale: boolean; _meta: ReturnType<typeof responseMeta>['_meta'] } {
  const now = Date.now();
  const entries: FreshnessEntry[] = [];

  // Check regulations table
  const regs = db.prepare('SELECT id, last_refreshed FROM regulations').all() as { id: string; last_refreshed: string }[];
  for (const r of regs) {
    const cadence = SOURCE_CADENCES[r.id] ?? 'monthly';
    const age = Math.floor((now - new Date(r.last_refreshed).getTime()) / 86400000);
    const threshold = (CADENCE_DAYS[cadence] ?? 30) * 2;
    entries.push({
      name: r.id,
      last_refreshed: r.last_refreshed,
      expected_cadence: cadence,
      age_days: age,
      stale: age > threshold,
    });
  }

  // Check ECHA lists and pesticide sources via db_metadata
  const metaRows = db.prepare("SELECT key, value FROM db_metadata WHERE key LIKE 'last_refreshed:%'").all() as { key: string; value: string }[];
  for (const m of metaRows) {
    const sourceName = m.key.replace('last_refreshed:', '');
    const cadence = SOURCE_CADENCES[sourceName] ?? 'monthly';
    const age = Math.floor((now - new Date(m.value).getTime()) / 86400000);
    const threshold = (CADENCE_DAYS[cadence] ?? 30) * 2;
    entries.push({
      name: sourceName,
      last_refreshed: m.value,
      expected_cadence: cadence,
      age_days: age,
      stale: age > threshold,
    });
  }

  const overall_stale = entries.some((e) => e.stale);
  return { sources: entries, overall_stale, ...responseMeta() };
}
