import type { RegulationId } from '../types.js';
import { REGULATIONS } from '../types.js';

/**
 * Canonicalises a user-supplied regulation identifier to a known RegulationId.
 *
 * Accepts:
 * - Exact RegulationId values: 'REACH', 'CLP', etc.
 * - Case-insensitive variants: 'reach', 'Reach', 'RoHs'
 * - Common alternative forms: '1907/2006' → 'REACH', '1272/2008' → 'CLP'
 *
 * Returns the canonical RegulationId or null if no match.
 *
 * Used by tools that accept regulation identifiers from agent input
 * (e.g. get_article, check_substance_status). The strict isRegulationId
 * type guard does NOT do canonicalisation — it only accepts exact matches.
 * This helper is the canonicaliser layer that runs before the type guard.
 */
export function canonicaliseRegulationId(input: string): RegulationId | null {
  if (!input) return null;
  const trimmed = input.trim();

  // Exact match (case-sensitive — already a valid RegulationId)
  for (const id of REGULATIONS) {
    if (id === trimmed) return id;
  }

  // Case-insensitive match (e.g. 'reach' → 'REACH', 'rohs' → 'RoHS')
  const upper = trimmed.toUpperCase();
  for (const id of REGULATIONS) {
    if (id.toUpperCase() === upper) return id;
  }

  // Common alternative forms (regulation/directive number → canonical ID)
  const aliases: Record<string, RegulationId> = {
    '1907/2006': 'REACH',
    '1907-2006': 'REACH',
    '1272/2008': 'CLP',
    '1272-2008': 'CLP',
    '2019/1021': 'POPs',
    '2019-1021': 'POPs',
    '2011/65': 'RoHS',
    '2011-65': 'RoHS',
    '2000/53': 'ELV',
    '2000-53': 'ELV',
  };
  // Trim leading "Reg ", "Regulation ", "Directive ", "(EC) ", "(EU) " prefixes
  const stripped = trimmed
    .replace(/^(?:Reg(?:ulation)?|Directive)\s+/i, '')
    .replace(/^\(?(?:EC|EU)\)?\s+/i, '')
    .trim();
  if (aliases[stripped]) return aliases[stripped];

  return null;
}
