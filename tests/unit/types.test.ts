import { describe, it, expect } from 'vitest';
import { isJurisdictionId, isRegulationId, JURISDICTIONS } from '../../src/types.js';

describe('isJurisdictionId', () => {
  it('accepts known jurisdictions', () => {
    for (const id of JURISDICTIONS) expect(isJurisdictionId(id)).toBe(true);
  });
  it('rejects unknown jurisdictions', () => {
    expect(isJurisdictionId('XX')).toBe(false);
    expect(isJurisdictionId('')).toBe(false);
  });
});

describe('isRegulationId', () => {
  it('accepts the 11 known regulations', () => {
    for (const id of [
      'REACH', 'CLP', 'POPs', 'RoHS', 'ELV',
      'TSCA', 'UK_REACH', 'K_REACH', '40_CFR_180', 'CODEX_MRL',
      'UNECE_GHS',
    ]) {
      expect(isRegulationId(id)).toBe(true);
    }
  });
});
