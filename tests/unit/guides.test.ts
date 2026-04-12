import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../helpers/paths.js';

interface GuideShape {
  regulation?: string;
  delegated_acts?: unknown[];
  proportionality?: unknown[];
  pitfalls?: unknown[];
  cross_regulation?: unknown[];
}

const __dirname = here(import.meta.url);
const GUIDES_DIR = join(__dirname, '../../data/guides');
const schema = JSON.parse(
  readFileSync(join(__dirname, '../../data/guides-schema.json'), 'utf-8'),
);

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

const REQUIRED_GUIDES = [
  'REACH.json', 'CLP.json', 'POPs.json', 'RoHS.json', 'ELV.json',
  'TSCA.json', 'UK_REACH.json', 'K_REACH.json', '40_CFR_180.json', 'CODEX_MRL.json',
];

describe('regulation guides', () => {
  const files = readdirSync(GUIDES_DIR).filter((f) => f.endsWith('.json'));

  it('all 10 required guides are present', () => {
    for (const required of REQUIRED_GUIDES) {
      expect(files, `missing guide: ${required}`).toContain(required);
    }
  });

  for (const file of files) {
    it(`${file} validates against the schema`, () => {
      const guide = JSON.parse(
        readFileSync(join(GUIDES_DIR, file), 'utf-8'),
      ) as GuideShape;
      const errors = validate(guide);
      expect(errors).toEqual([]);
    });
  }
});
