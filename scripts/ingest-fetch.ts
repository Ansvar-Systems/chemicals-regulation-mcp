import { REGULATIONS_MANIFEST } from './regulations-manifest.js';
import { fetchEurLex } from './fetch-eurlex.js';
import { fetchEcfr } from './fetch-ecfr.js';

async function main(): Promise<void> {
  const errors: string[] = [];
  for (const m of REGULATIONS_MANIFEST) {
    try {
      if (m.source === 'EUR_LEX') {
        await fetchEurLex(m.id);
        console.log(`fetched ${m.id}`);
      } else if (m.source === 'ECFR') {
        await fetchEcfr(m.id);
        console.log(`fetched ${m.id}`);
      } else {
        console.log(`skipping ${m.id} (source=${m.source}, separate fetcher)`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${m.id}: ${msg}`);
      console.error(`FAILED ${m.id}: ${msg}`);
    }
  }
  if (errors.length > 0) {
    console.error(`\n${errors.length} fetch failures`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
