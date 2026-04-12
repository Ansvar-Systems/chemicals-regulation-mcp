import type Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { responseMeta } from '../meta-envelope.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

let cachedVersion: string | null = null;
function getVersion(): string {
  if (cachedVersion) return cachedVersion;
  try {
    const pkg = JSON.parse(readFileSync(join(__dirname, '../../package.json'), 'utf-8')) as { version: string };
    cachedVersion = pkg.version;
  } catch {
    cachedVersion = '0.0.0';
  }
  return cachedVersion;
}

export function about(
  db: Database.Database,
  _raw: unknown,
): unknown {
  const regCount = (db.prepare('SELECT COUNT(*) AS n FROM regulations').get() as { n: number }).n;
  const regIds = (db.prepare('SELECT id FROM regulations ORDER BY id').all() as { id: string }[]).map((r) => r.id);
  const jurisdictions = (db.prepare('SELECT id FROM jurisdictions ORDER BY id').all() as { id: string }[]).map((r) => r.id);
  const listNames = (db.prepare('SELECT DISTINCT list_name FROM substance_statuses ORDER BY list_name').all() as { list_name: string }[]).map((r) => r.list_name);

  return {
    mcp_name: 'chemicals-regulation-mcp',
    version: getVersion(),
    description: 'Cross-jurisdictional chemicals regulation covering REACH, CLP, TSCA, GHS, and pesticide MRLs from US EPA and Codex Alimentarius.',
    categories: ['regulatory_publications'],
    regulations_covered: regIds,
    regulations_count: regCount,
    substance_lists: listNames,
    jurisdictions,
    tools: 19,
    data_sources: 15,
    ...responseMeta(),
  };
}
