import type Database from 'better-sqlite3';
import { z } from 'zod';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isRegulationId } from '../types.js';
import { responseMeta } from '../meta-envelope.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const GUIDES_DIR = join(__dirname, '../../data/guides');

export const GetRegulationGuideInput = z.object({
  regulation: z.string(),
  detail_level: z.enum(['quick', 'full']).default('quick'),
});

export function getRegulationGuide(
  _db: Database.Database,
  raw: unknown,
): unknown {
  const input = GetRegulationGuideInput.parse(raw);

  if (!isRegulationId(input.regulation)) {
    return {
      regulation: input.regulation,
      guide_available: false,
      fallback: {
        message: 'No guide available for this regulation. Try list_regulations and check_applicability.',
        suggested_tools: ['list_regulations', 'check_applicability'],
      },
      ...responseMeta(),
    };
  }

  const guidePath = join(GUIDES_DIR, `${input.regulation}.json`);
  if (!existsSync(guidePath)) {
    return {
      regulation: input.regulation,
      guide_available: false,
      fallback: {
        message: 'No guide available for this regulation. Try list_regulations and check_applicability.',
        suggested_tools: ['list_regulations', 'check_applicability'],
      },
      ...responseMeta(),
    };
  }

  const guide = JSON.parse(readFileSync(guidePath, 'utf-8')) as Record<string, unknown>;

  if (input.detail_level === 'quick') {
    // Return abbreviated view: top 3 pitfalls, no key_articles
    const pitfalls = Array.isArray(guide.pitfalls) ? guide.pitfalls.slice(0, 3) : guide.pitfalls;
    return {
      regulation: guide.regulation,
      short_name: guide.short_name,
      delegated_acts: guide.delegated_acts,
      proportionality: guide.proportionality,
      pitfalls,
      cross_regulation: guide.cross_regulation,
      guide_available: true,
      detail_level: 'quick',
      ...responseMeta(),
    };
  }

  // Full detail: return everything
  return {
    ...guide,
    guide_available: true,
    detail_level: 'full',
    ...responseMeta(),
  };
}
