import type Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { responseMeta, withCitationPerItem, type Citation } from '../meta-envelope.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const SOURCES_PATH = join(__dirname, '../../sources.json');

interface SourceEntry {
  name: string;
  authority: string;
  official_url: string;
  retrieval_method: string;
  format: string;
  update_frequency: string;
  license: string;
  coverage: string;
}

let cachedSources: SourceEntry[] | null = null;

function loadSources(): SourceEntry[] {
  if (cachedSources) return cachedSources;
  try {
    cachedSources = JSON.parse(readFileSync(SOURCES_PATH, 'utf-8')) as SourceEntry[];
  } catch {
    cachedSources = [];
  }
  return cachedSources;
}

export function listSources(
  _db: Database.Database,
  _raw: unknown,
): { sources: Array<SourceEntry & { _citation: Citation }>; _meta: ReturnType<typeof responseMeta>['_meta'] } {
  const sources = loadSources();
  const results = withCitationPerItem(sources, (s) => ({
    canonical_ref: s.name,
    display_text: `${s.name} (${s.authority})`,
    source_url: s.official_url,
    lookup: { tool: 'list_sources', args: {} },
  }));
  return { sources: results, ...responseMeta() };
}
