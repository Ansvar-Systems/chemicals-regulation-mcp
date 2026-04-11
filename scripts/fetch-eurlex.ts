import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REGULATIONS_MANIFEST } from './regulations-manifest.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const RAW_DIR = join(__dirname, '..', 'data', 'raw');

export async function fetchEurLex(id: string): Promise<string> {
  const manifest = REGULATIONS_MANIFEST.find((m) => m.id === id);
  if (!manifest || manifest.source !== 'EUR_LEX' || !manifest.akn_url) {
    throw new Error(`No EUR_LEX manifest entry or akn_url for ${id}`);
  }
  mkdirSync(RAW_DIR, { recursive: true });
  const outPath = join(RAW_DIR, `${id}.xml`);

  // In CI: actually fetch. Locally during tests: if `FETCH_MODE=offline`, reuse an existing file.
  if (process.env.FETCH_MODE === 'offline' && existsSync(outPath)) {
    return readFileSync(outPath, 'utf-8');
  }

  const res = await fetch(manifest.akn_url, {
    headers: { Accept: 'application/xml' },
  });
  if (!res.ok) throw new Error(`Fetch ${manifest.akn_url} failed: ${res.status}`);
  const xml = await res.text();
  writeFileSync(outPath, xml, 'utf-8');
  return xml;
}
