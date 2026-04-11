import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../helpers/paths.js';

const __dirname = here(import.meta.url);
const GUIDES_DIR = join(__dirname, '../../data/guides');
const schema = JSON.parse(
  readFileSync(join(__dirname, '../../data/guides-schema.json'), 'utf-8'),
);

interface GuideShape {
  regulation?: string;
  delegated_acts?: unknown[];
  proportionality?: unknown[];
  pitfalls?: unknown[];
  cross_regulation?: unknown[];
}

function validate(guide: GuideShape): string[] {
  const errors: string[] = [];
  for (const key of schema.required as string[]) {
    if (!(key in guide)) errors.push(`missing required field: ${key}`);
  }
  if (Array.isArray(guide.pitfalls) && guide.pitfalls.length < 3) {
    errors.push(`pitfalls must have at least 3 entries`);
  }
  return errors;
}

describe('regulation guides', () => {
  it('REACH.json exists and is valid', () => {
    const guide = JSON.parse(
      readFileSync(join(GUIDES_DIR, 'REACH.json'), 'utf-8'),
    ) as GuideShape;
    const errors = validate(guide);
    expect(errors).toEqual([]);
  });
});
