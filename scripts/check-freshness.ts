import Database from 'better-sqlite3';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..');
const DB_PATH = join(ROOT, 'data', 'regulations.db');

const CADENCE_DAYS: Record<string, number> = {
  daily: 1, weekly: 7, monthly: 30, quarterly: 90, annual: 365,
};

const SOURCE_CADENCES: Record<string, string> = {
  REACH: 'monthly', CLP: 'monthly', POPs: 'monthly', RoHS: 'monthly', ELV: 'monthly',
  TSCA: 'monthly', '40_CFR_180': 'monthly', UK_REACH: 'monthly', K_REACH: 'monthly',
  UNECE_GHS: 'annual',
};

async function main(): Promise<void> {
  if (!existsSync(DB_PATH)) {
    console.error('data/regulations.db not found. Run npm run build:db first.');
    process.exit(1);
  }

  const db = new Database(DB_PATH, { readonly: true });
  const now = Date.now();
  const stale: string[] = [];

  try {
    const regs = db.prepare('SELECT id, last_refreshed FROM regulations').all() as { id: string; last_refreshed: string }[];
    for (const r of regs) {
      const cadence = SOURCE_CADENCES[r.id] ?? 'monthly';
      const ageDays = Math.floor((now - new Date(r.last_refreshed).getTime()) / 86400000);
      const threshold = (CADENCE_DAYS[cadence] ?? 30) * 2;
      const isStale = ageDays > threshold;
      const marker = isStale ? 'STALE' : 'OK';
      console.log(`${marker} ${r.id}: ${ageDays}d old (cadence: ${cadence}, threshold: ${threshold}d)`);
      if (isStale) stale.push(r.id);
    }

    if (stale.length > 0) {
      console.error(`\n${stale.length} source(s) are stale: ${stale.join(', ')}`);
      process.exit(1);
    }
    console.log('\nAll sources within freshness thresholds');
  } finally {
    db.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
