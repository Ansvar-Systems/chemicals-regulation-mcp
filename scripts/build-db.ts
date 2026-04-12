import Database from 'better-sqlite3';
import { readFileSync, mkdirSync, existsSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RegulationId } from '../src/types.js';
import { ingestEurLex } from './ingest-eurlex.js';
import { REGULATIONS_MANIFEST } from './regulations-manifest.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..');
const DB_PATH = join(ROOT, 'data', 'regulations.db');
const SCHEMA_PATH = join(ROOT, 'scripts', 'schema.sql');

const JURISDICTIONS = [
  { id: 'EU', name: 'European Union', region: 'Europe' },
  { id: 'US', name: 'United States', region: 'North America' },
  { id: 'UK', name: 'United Kingdom', region: 'Europe' },
  { id: 'KR', name: 'Republic of Korea', region: 'Asia' },
  { id: 'INTL', name: 'International / Global', region: 'Global' },
];

async function buildDatabase(): Promise<void> {
  mkdirSync(dirname(DB_PATH), { recursive: true });
  if (existsSync(DB_PATH)) unlinkSync(DB_PATH);

  const db = new Database(DB_PATH);
  try {
    const schema = readFileSync(SCHEMA_PATH, 'utf-8');
    db.exec(schema);

    const insertJurisdiction = db.prepare(
      'INSERT INTO jurisdictions (id, name, region) VALUES (?, ?, ?)',
    );
    const tx = db.transaction((rows: typeof JURISDICTIONS) => {
      for (const r of rows) insertJurisdiction.run(r.id, r.name, r.region);
    });
    tx(JURISDICTIONS);

    // Helper: ingest a EUR-Lex regulation if its raw XML file exists.
    // source_version uses the manifest's effective_date (not the build date)
    // so freshness scripts in Tasks 62/63 can detect actual source changes.
    const ingestEurLexFromRaw = (id: RegulationId): void => {
      const xmlPath = join(ROOT, 'data', 'raw', `${id}.xml`);
      if (!existsSync(xmlPath)) {
        console.warn(`Warning: ${xmlPath} not found — run 'npm run ingest:fetch' first or 'FETCH_MODE=offline' with a copy of the test fixture`);
        return;
      }
      const manifest = REGULATIONS_MANIFEST.find((m) => m.id === id);
      if (!manifest) {
        console.warn(`Warning: no manifest entry for ${id}, skipping ingestion`);
        return;
      }
      const xml = readFileSync(xmlPath, 'utf-8');
      ingestEurLex(db, {
        // Type assertion: id is constrained by the call site below
        id: manifest.id,
        xml,
        source_url: manifest.source_url,
        source_version: manifest.effective_date,
      });
      console.log(`Ingested ${id}`);
    };

    ingestEurLexFromRaw('REACH');
    ingestEurLexFromRaw('CLP');
    ingestEurLexFromRaw('POPs');
    ingestEurLexFromRaw('RoHS');
    ingestEurLexFromRaw('ELV');

    const setMeta = db.prepare('INSERT INTO db_metadata (key, value) VALUES (?, ?)');
    setMeta.run('schema_version', '1');
    setMeta.run('built_at', new Date().toISOString());
    setMeta.run('category', 'compliance');
    setMeta.run('mcp_name', 'chemicals-regulation-mcp');

    db.exec('VACUUM');
    db.pragma('journal_mode = DELETE');
  } finally {
    db.close();
  }

  console.log(`Database created at: ${DB_PATH}`);
}

buildDatabase().catch((err) => {
  console.error(err);
  process.exit(1);
});
