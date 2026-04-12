import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..');
const RAW_DIR = join(ROOT, 'data', 'raw');
const HASH_FILE = join(ROOT, 'data', '.source-hashes.json');
const CHANGED_FLAG = join(ROOT, '.ingest-changed');
const SUMMARY_FILE = join(ROOT, '.ingest-summary');

function sha256(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

async function main(): Promise<void> {
  if (!existsSync(RAW_DIR)) {
    console.log('No raw data directory — skipping diff');
    writeFileSync(CHANGED_FLAG, 'false');
    writeFileSync(SUMMARY_FILE, 'no raw data');
    return;
  }

  const files = readdirSync(RAW_DIR).filter((f) => !f.startsWith('.'));
  const currentHashes: Record<string, string> = {};
  for (const f of files) {
    const content = readFileSync(join(RAW_DIR, f), 'utf-8');
    currentHashes[f] = sha256(content);
  }

  let previousHashes: Record<string, string> = {};
  if (existsSync(HASH_FILE)) {
    previousHashes = JSON.parse(readFileSync(HASH_FILE, 'utf-8')) as Record<string, string>;
  }

  const changed: string[] = [];
  const added: string[] = [];
  const removed: string[] = [];

  for (const [file, hash] of Object.entries(currentHashes)) {
    if (!(file in previousHashes)) {
      added.push(file);
    } else if (previousHashes[file] !== hash) {
      changed.push(file);
    }
  }
  for (const file of Object.keys(previousHashes)) {
    if (!(file in currentHashes)) {
      removed.push(file);
    }
  }

  const hasChanges = changed.length > 0 || added.length > 0 || removed.length > 0;
  writeFileSync(CHANGED_FLAG, String(hasChanges));

  const summary = [
    `changed: ${changed.join(', ') || 'none'}`,
    `added: ${added.join(', ') || 'none'}`,
    `removed: ${removed.join(', ') || 'none'}`,
  ].join('\n');
  writeFileSync(SUMMARY_FILE, summary);

  // Save current hashes for next run
  writeFileSync(HASH_FILE, JSON.stringify(currentHashes, null, 2) + '\n');

  console.log(hasChanges ? `Sources changed:\n${summary}` : 'No source changes detected');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
