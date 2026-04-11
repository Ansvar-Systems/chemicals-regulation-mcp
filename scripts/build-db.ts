import Database from 'better-sqlite3';
import { readFileSync, mkdirSync, existsSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ingestEurLex } from './ingest-eurlex.js';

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

    // Ingest REACH from data/raw/REACH.xml (populated by `npm run ingest:fetch`)
    const reachXmlPath = join(ROOT, 'data', 'raw', 'REACH.xml');
    if (existsSync(reachXmlPath)) {
      const reachXml = readFileSync(reachXmlPath, 'utf-8');
      ingestEurLex(db, {
        id: 'REACH',
        xml: reachXml,
        source_url: 'https://eur-lex.europa.eu/eli/reg/2006/1907',
        source_version: new Date().toISOString().slice(0, 10),
      });
      console.log('Ingested REACH');
    } else {
      console.warn(`Warning: ${reachXmlPath} not found — run 'npm run ingest:fetch' first or 'FETCH_MODE=offline' with a copy of the test fixture`);
    }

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
