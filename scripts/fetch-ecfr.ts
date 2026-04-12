import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RegulationId } from '../src/types.js';
import { REGULATIONS_MANIFEST } from './regulations-manifest.js';
import type { EcfrDocument } from './ingest-ecfr.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const RAW_DIR = join(__dirname, '..', 'data', 'raw');

export async function fetchEcfr(id: RegulationId): Promise<EcfrDocument> {
  const manifest = REGULATIONS_MANIFEST.find((m) => m.id === id);
  if (!manifest || manifest.source !== 'ECFR') {
    throw new Error(`No ECFR manifest entry for ${id}`);
  }
  mkdirSync(RAW_DIR, { recursive: true });
  const outPath = join(RAW_DIR, `${id}.json`);

  if (process.env.FETCH_MODE === 'offline' && existsSync(outPath)) {
    return JSON.parse(readFileSync(outPath, 'utf-8')) as EcfrDocument;
  }

  // eCFR API: fetch the full title XML/JSON for the relevant subchapter.
  // The actual API URL may vary; this is a placeholder that must be validated
  // against the live eCFR API during the first online fetch.
  const apiUrl = manifest.source_url.replace('/current/', '/api/versioner/v1/full/');
  const res = await fetch(apiUrl, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`eCFR fetch ${apiUrl} failed: ${res.status}`);
  const doc = (await res.json()) as EcfrDocument;
  writeFileSync(outPath, JSON.stringify(doc, null, 2), 'utf-8');
  return doc;
}
