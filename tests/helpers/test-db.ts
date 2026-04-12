import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from './paths.js';
import { ingestEurLex } from '../../scripts/ingest-eurlex.js';
import { ingestEcfr } from '../../scripts/ingest-ecfr.js';
import { ingestEchaSvhc } from '../../scripts/ingest-echa-svhc.js';
import { ingestEchaAnnexXvii } from '../../scripts/ingest-echa-annex-xvii.js';
import { ingestEchaAnnexXiv } from '../../scripts/ingest-echa-annex-xiv.js';
import type { EcfrDocument } from '../../scripts/ingest-ecfr.js';
import { seedEvidenceRequirements } from '../../scripts/seed-evidence-requirements.js';
import type { EvidenceRequirementSeed } from '../../scripts/seed-evidence-requirements.js';
import { ingestEpaPpls } from '../../scripts/ingest-epa-ppls.js';
import { ingestCodexMrls } from '../../scripts/ingest-codex-mrls.js';
import { ingest40Cfr180 } from '../../scripts/ingest-40cfr180.js';
import { seedCommodities } from '../../scripts/seed-commodities.js';
import type { CommodityEntry } from '../../scripts/seed-commodities.js';

const __dirname = here(import.meta.url);
const ROOT = join(__dirname, '../..');
const SCHEMA = readFileSync(join(ROOT, 'scripts/schema.sql'), 'utf-8');

const JURISDICTIONS = [
  { id: 'EU', name: 'European Union', region: 'Europe' },
  { id: 'US', name: 'United States', region: 'North America' },
  { id: 'UK', name: 'United Kingdom', region: 'Europe' },
  { id: 'KR', name: 'Republic of Korea', region: 'Asia' },
  { id: 'INTL', name: 'International / Global', region: 'Global' },
];

/**
 * Creates an in-memory DB with schema, jurisdictions, and all EUR-Lex regulations
 * from test fixtures. Used by tool tests that need a realistic dataset.
 */
export function createTestDb(): Database.Database {
  const db = new Database(':memory:');
  db.exec(SCHEMA);

  const insJ = db.prepare('INSERT INTO jurisdictions (id, name, region) VALUES (?, ?, ?)');
  for (const j of JURISDICTIONS) insJ.run(j.id, j.name, j.region);

  // Ingest EU regulations
  for (const fixture of ['eurlex-reach-abbrev.xml', 'eurlex-clp-abbrev.xml', 'eurlex-pops-abbrev.xml', 'eurlex-rohs-abbrev.xml', 'eurlex-elv-abbrev.xml']) {
    const id = fixture === 'eurlex-reach-abbrev.xml' ? 'REACH'
      : fixture === 'eurlex-clp-abbrev.xml' ? 'CLP'
      : fixture === 'eurlex-pops-abbrev.xml' ? 'POPs'
      : fixture === 'eurlex-rohs-abbrev.xml' ? 'RoHS'
      : 'ELV';
    const xml = readFileSync(join(ROOT, 'tests/fixtures', fixture), 'utf-8');
    ingestEurLex(db, {
      id,
      xml,
      source_url: `https://eur-lex.europa.eu/eli/test/${id.toLowerCase()}`,
      source_version: '2026-04-11',
    });
  }

  // Ingest TSCA
  const tscaFixture: EcfrDocument = JSON.parse(
    readFileSync(join(ROOT, 'tests/fixtures/ecfr-tsca-abbrev.json'), 'utf-8'),
  );
  ingestEcfr(db, {
    id: 'TSCA',
    ecfrDocument: tscaFixture,
    source_url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-R',
    source_version: '2026-04-11',
  });

  // Ingest ECHA lists
  const svhc = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/echa-svhc-abbrev.json'), 'utf-8'));
  ingestEchaSvhc(db, { entries: svhc.entries, source_url: svhc.source_url });

  const xvii = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/echa-annex-xvii-abbrev.json'), 'utf-8'));
  ingestEchaAnnexXvii(db, { entries: xvii.entries, source_url: xvii.source_url });

  const xiv = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/echa-annex-xiv-abbrev.json'), 'utf-8'));
  ingestEchaAnnexXiv(db, { entries: xiv.entries, source_url: xiv.source_url });

  // Seed evidence requirements
  const evidencePath = join(ROOT, 'data/evidence-requirements-seed.json');
  const evidenceEntries = JSON.parse(readFileSync(evidencePath, 'utf-8')) as EvidenceRequirementSeed[];
  seedEvidenceRequirements(db, evidenceEntries);

  // Ingest 40 CFR 180 MRLs
  const cfr180Fixture: EcfrDocument = JSON.parse(
    readFileSync(join(ROOT, 'tests/fixtures/ecfr-40cfr180-abbrev.json'), 'utf-8'),
  );
  ingest40Cfr180(db, {
    ecfrDocument: cfr180Fixture,
    source_url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-E/part-180',
    source_version: '2026-04-11',
  });

  // Ingest Codex MRLs
  const codexXml = readFileSync(join(ROOT, 'tests/fixtures/codex-mrl-abbrev.xml'), 'utf-8');
  ingestCodexMrls(db, {
    xml: codexXml,
    source_url: 'https://www.fao.org/fao-who-codexalimentarius/codex-texts/dbs/pestres/en/',
  });

  // Ingest EPA PPLS
  const ppls = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/epa-ppls-abbrev.json'), 'utf-8'));
  ingestEpaPpls(db, { actives: ppls.actives, source_url: ppls.source_url });

  // Seed commodities
  const commodities = JSON.parse(readFileSync(join(ROOT, 'data/commodities-seed.json'), 'utf-8')) as Record<string, CommodityEntry[]>;
  seedCommodities(db, { commodities });

  return db;
}
