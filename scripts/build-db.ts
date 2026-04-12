import Database from 'better-sqlite3';
import { readFileSync, mkdirSync, existsSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RegulationId } from '../src/types.js';
import { ingestEurLex } from './ingest-eurlex.js';
import { ingestEcfr } from './ingest-ecfr.js';
import type { EcfrDocument } from './ingest-ecfr.js';
import { ingest40Cfr180 } from './ingest-40cfr180.js';
import { ingestUkLegislation } from './ingest-uk-legislation.js';
import { ingestKReach } from './ingest-k-reach.js';
import { ingestUneceGhs } from './ingest-unece-ghs.js';
import { ingestEchaSvhc } from './ingest-echa-svhc.js';
import type { SvhcEntry } from './ingest-echa-svhc.js';
import { ingestEchaAnnexXvii } from './ingest-echa-annex-xvii.js';
import type { AnnexXviiEntry } from './ingest-echa-annex-xvii.js';
import { ingestEchaAnnexXiv } from './ingest-echa-annex-xiv.js';
import type { AnnexXivEntry } from './ingest-echa-annex-xiv.js';
import { ingestEpaPpls } from './ingest-epa-ppls.js';
import type { PplsActive } from './ingest-epa-ppls.js';
import { ingestCodexMrls } from './ingest-codex-mrls.js';
import { seedCommodities } from './seed-commodities.js';
import type { CommodityEntry } from './seed-commodities.js';
import { seedEvidenceRequirements } from './seed-evidence-requirements.js';
import type { EvidenceRequirementSeed } from './seed-evidence-requirements.js';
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

    // Helper: ingest an eCFR regulation if its raw JSON file exists.
    const ingestEcfrFromRaw = (id: RegulationId): void => {
      const jsonPath = join(ROOT, 'data', 'raw', `${id}.json`);
      if (!existsSync(jsonPath)) {
        console.warn(`Warning: ${jsonPath} not found — run 'npm run ingest:fetch' first`);
        return;
      }
      const manifest = REGULATIONS_MANIFEST.find((m) => m.id === id);
      if (!manifest) {
        console.warn(`Warning: no manifest entry for ${id}, skipping ingestion`);
        return;
      }
      const doc: EcfrDocument = JSON.parse(readFileSync(jsonPath, 'utf-8'));
      ingestEcfr(db, {
        id: manifest.id,
        ecfrDocument: doc,
        source_url: manifest.source_url,
        source_version: manifest.effective_date,
      });
      console.log(`Ingested ${id}`);
    };

    ingestEcfrFromRaw('TSCA');

    // 40 CFR 180 uses the extended wrapper that also populates the mrls table
    const cfr180Path = join(ROOT, 'data', 'raw', '40_CFR_180.json');
    if (existsSync(cfr180Path)) {
      const cfr180Manifest = REGULATIONS_MANIFEST.find((m) => m.id === '40_CFR_180');
      if (cfr180Manifest) {
        const doc: EcfrDocument = JSON.parse(readFileSync(cfr180Path, 'utf-8'));
        ingest40Cfr180(db, {
          ecfrDocument: doc,
          source_url: cfr180Manifest.source_url,
          source_version: cfr180Manifest.effective_date,
        });
        console.log('Ingested 40_CFR_180');
      }
    }

    // Helper: ingest a UK legislation source if its raw XML file exists.
    const ingestUkFromRaw = (id: RegulationId): void => {
      const xmlPath = join(ROOT, 'data', 'raw', `${id}.xml`);
      if (!existsSync(xmlPath)) {
        console.warn(`Warning: ${xmlPath} not found — run 'npm run ingest:fetch' first`);
        return;
      }
      const manifest = REGULATIONS_MANIFEST.find((m) => m.id === id);
      if (!manifest) {
        console.warn(`Warning: no manifest entry for ${id}, skipping ingestion`);
        return;
      }
      const xml = readFileSync(xmlPath, 'utf-8');
      ingestUkLegislation(db, {
        id: manifest.id,
        xml,
        source_url: manifest.source_url,
        source_version: manifest.effective_date,
      });
      console.log(`Ingested ${id}`);
    };

    ingestUkFromRaw('UK_REACH');

    // Helper: ingest K-REACH from raw HTML
    const kReachPath = join(ROOT, 'data', 'raw', 'K_REACH.html');
    if (existsSync(kReachPath)) {
      const kReachManifest = REGULATIONS_MANIFEST.find((m) => m.id === 'K_REACH');
      if (kReachManifest) {
        const html = readFileSync(kReachPath, 'utf-8');
        ingestKReach(db, {
          id: 'K_REACH',
          html,
          source_url: kReachManifest.source_url,
          source_version: kReachManifest.effective_date,
        });
        console.log('Ingested K_REACH');
      }
    }

    // UNECE GHS from pre-extracted text
    const ghsPath = join(ROOT, 'data', 'raw', 'UNECE_GHS.txt');
    if (existsSync(ghsPath)) {
      const ghsManifest = REGULATIONS_MANIFEST.find((m) => m.id === 'UNECE_GHS');
      if (ghsManifest) {
        const text = readFileSync(ghsPath, 'utf-8');
        ingestUneceGhs(db, {
          text,
          source_url: ghsManifest.source_url,
          source_version: ghsManifest.effective_date,
        });
        console.log('Ingested UNECE_GHS');
      }
    }

    // ECHA substance lists
    const svhcPath = join(ROOT, 'data', 'raw', 'echa-svhc.json');
    if (existsSync(svhcPath)) {
      const { entries } = JSON.parse(readFileSync(svhcPath, 'utf-8')) as { entries: SvhcEntry[] };
      ingestEchaSvhc(db, { entries, source_url: 'https://echa.europa.eu/candidate-list-table' });
      console.log('Ingested SVHC');
    }

    const annexXviiPath = join(ROOT, 'data', 'raw', 'echa-annex-xvii.json');
    if (existsSync(annexXviiPath)) {
      const { entries } = JSON.parse(readFileSync(annexXviiPath, 'utf-8')) as { entries: AnnexXviiEntry[] };
      ingestEchaAnnexXvii(db, { entries, source_url: 'https://echa.europa.eu/substances-restricted-under-reach' });
      console.log('Ingested Annex XVII');
    }

    // Codex MRLs
    const codexPath = join(ROOT, 'data', 'raw', 'codex-mrls.xml');
    if (existsSync(codexPath)) {
      const xml = readFileSync(codexPath, 'utf-8');
      ingestCodexMrls(db, {
        xml,
        source_url: 'https://www.fao.org/fao-who-codexalimentarius/codex-texts/dbs/pestres/en/',
      });
      console.log('Ingested Codex MRLs');
    }

    // EPA PPLS active substance registrations
    const pplsPath = join(ROOT, 'data', 'raw', 'epa-ppls.json');
    if (existsSync(pplsPath)) {
      const { actives } = JSON.parse(readFileSync(pplsPath, 'utf-8')) as { actives: PplsActive[] };
      ingestEpaPpls(db, { actives, source_url: 'https://ordspub.epa.gov/ords/pesticides/f?p=PPLS:1' });
      console.log('Ingested EPA PPLS');
    }

    const annexXivPath = join(ROOT, 'data', 'raw', 'echa-annex-xiv.json');
    if (existsSync(annexXivPath)) {
      const { entries } = JSON.parse(readFileSync(annexXivPath, 'utf-8')) as { entries: AnnexXivEntry[] };
      ingestEchaAnnexXiv(db, { entries, source_url: 'https://echa.europa.eu/authorisation-list' });
      console.log('Ingested Annex XIV');
    }

    // Seed evidence requirements
    const evidenceSeedPath = join(ROOT, 'data', 'evidence-requirements-seed.json');
    if (existsSync(evidenceSeedPath)) {
      const entries = JSON.parse(readFileSync(evidenceSeedPath, 'utf-8')) as EvidenceRequirementSeed[];
      seedEvidenceRequirements(db, entries);
      console.log('Seeded evidence requirements');
    }

    // Seed commodity codes
    const commoditySeedPath = join(ROOT, 'data', 'commodities-seed.json');
    if (existsSync(commoditySeedPath)) {
      const commodities = JSON.parse(readFileSync(commoditySeedPath, 'utf-8')) as Record<string, CommodityEntry[]>;
      seedCommodities(db, { commodities });
      console.log('Seeded commodities');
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
