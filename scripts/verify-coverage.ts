import Database from 'better-sqlite3';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CoverageData } from './update-coverage.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..');
const DB_PATH = join(ROOT, 'data', 'regulations.db');
const COVERAGE_PATH = join(ROOT, 'data', 'coverage.json');

export interface VerificationResult {
  passed: boolean;
  checks: Array<{ name: string; passed: boolean; detail: string }>;
}

export function verifyCoverage(db: Database.Database, coverage: CoverageData): VerificationResult {
  const checks: VerificationResult['checks'] = [];

  // Check 1: each source item_count matches DB
  for (const src of coverage.sources) {
    const row = db.prepare('SELECT COUNT(*) AS n FROM articles WHERE regulation_id = ?').get(src.name) as { n: number };
    const match = row.n === src.item_count;
    checks.push({
      name: `source_count:${src.name}`,
      passed: match,
      detail: match ? `${row.n} items` : `expected ${src.item_count}, got ${row.n}`,
    });
  }

  // Check 2: summary.regulations matches DB
  const regCount = (db.prepare('SELECT COUNT(*) AS n FROM regulations').get() as { n: number }).n;
  checks.push({
    name: 'summary_regulations',
    passed: regCount === coverage.summary.regulations,
    detail: regCount === coverage.summary.regulations ? `${regCount}` : `expected ${coverage.summary.regulations}, got ${regCount}`,
  });

  // Check 3: all 19 tools listed
  checks.push({
    name: 'tools_count',
    passed: coverage.tools.length === 19,
    detail: `${coverage.tools.length} tools`,
  });

  // Check 4: total_items is consistent
  const sourceTotal = coverage.sources.reduce((sum, s) => sum + s.item_count, 0)
    + coverage.summary.substance_statuses + coverage.summary.mrls + coverage.summary.pesticide_actives;
  checks.push({
    name: 'total_items_consistent',
    passed: sourceTotal === coverage.summary.total_items,
    detail: sourceTotal === coverage.summary.total_items ? `${sourceTotal}` : `sum=${sourceTotal}, stated=${coverage.summary.total_items}`,
  });

  return {
    passed: checks.every((c) => c.passed),
    checks,
  };
}

async function main(): Promise<void> {
  if (!existsSync(COVERAGE_PATH)) {
    console.error('data/coverage.json not found. Run npm run coverage:update first.');
    process.exit(1);
  }
  if (!existsSync(DB_PATH)) {
    console.error('data/regulations.db not found. Run npm run build:db first.');
    process.exit(1);
  }

  const coverage = JSON.parse(readFileSync(COVERAGE_PATH, 'utf-8')) as CoverageData;
  const db = new Database(DB_PATH, { readonly: true });
  try {
    const result = verifyCoverage(db, coverage);
    for (const c of result.checks) {
      console.log(`${c.passed ? 'PASS' : 'FAIL'} ${c.name}: ${c.detail}`);
    }
    if (!result.passed) {
      console.error('\nCoverage verification FAILED');
      process.exit(1);
    }
    console.log('\nCoverage consistent');
  } finally {
    db.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
