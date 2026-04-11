import { describe, it, expect } from 'vitest';
import { canonicaliseRegulationId } from '../../../src/lib/slug.js';

describe('canonicaliseRegulationId', () => {
  it('returns exact RegulationId values unchanged', () => {
    expect(canonicaliseRegulationId('REACH')).toBe('REACH');
    expect(canonicaliseRegulationId('CLP')).toBe('CLP');
    expect(canonicaliseRegulationId('40_CFR_180')).toBe('40_CFR_180');
  });

  it('canonicalises case-insensitive variants', () => {
    expect(canonicaliseRegulationId('reach')).toBe('REACH');
    expect(canonicaliseRegulationId('Reach')).toBe('REACH');
    expect(canonicaliseRegulationId('RoHS')).toBe('RoHS');
    expect(canonicaliseRegulationId('rohs')).toBe('RoHS');
  });

  it('resolves regulation number aliases', () => {
    expect(canonicaliseRegulationId('1907/2006')).toBe('REACH');
    expect(canonicaliseRegulationId('1272/2008')).toBe('CLP');
    expect(canonicaliseRegulationId('Reg 1907/2006')).toBe('REACH');
    expect(canonicaliseRegulationId('Regulation (EC) 1907/2006')).toBe('REACH');
  });

  it('returns null for unknown identifiers', () => {
    expect(canonicaliseRegulationId('UNKNOWN')).toBe(null);
    expect(canonicaliseRegulationId('')).toBe(null);
    expect(canonicaliseRegulationId('XYZ')).toBe(null);
  });

  it('handles whitespace', () => {
    expect(canonicaliseRegulationId('  REACH  ')).toBe('REACH');
    expect(canonicaliseRegulationId('  reach  ')).toBe('REACH');
  });
});
