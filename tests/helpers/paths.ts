import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * ESM-safe equivalent of __dirname for the calling test file.
 * Usage: const __dirname = here(import.meta.url);
 */
export function here(metaUrl: string): string {
  return dirname(fileURLToPath(metaUrl));
}
