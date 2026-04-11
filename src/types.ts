export const JURISDICTIONS = ['EU', 'US', 'UK', 'KR', 'INTL'] as const;
export type JurisdictionId = (typeof JURISDICTIONS)[number];

export const REGULATIONS = [
  'REACH', 'CLP', 'POPs', 'RoHS', 'ELV',
  'TSCA', 'UK_REACH', 'K_REACH', '40_CFR_180', 'CODEX_MRL',
  'UNECE_GHS',
] as const;
export type RegulationId = (typeof REGULATIONS)[number];

export function isJurisdictionId(s: string): s is JurisdictionId {
  return (JURISDICTIONS as readonly string[]).includes(s);
}

export function isRegulationId(s: string): s is RegulationId {
  return (REGULATIONS as readonly string[]).includes(s);
}

export interface Regulation {
  id: RegulationId;
  official_id: string;
  jurisdiction_id: JurisdictionId;
  title_en: string;
  summary_en: string | null;
  in_force_date: string | null;
  effective_date: string | null;
  source_url: string;
  source_version: string;
  last_refreshed: string;
}

export interface Article {
  id: number;
  regulation_id: RegulationId;
  article_number: string;
  title_en: string | null;
  body_en: string;
  parent_path: string | null;
}

export interface Recital {
  id: number;
  regulation_id: RegulationId;
  recital_number: number;
  body_en: string;
}

export interface Definition {
  id: number;
  regulation_id: RegulationId;
  term: string;
  definition_en: string;
}

export interface AnnexEntry {
  id: number;
  regulation_id: RegulationId;
  annex: string;
  entry_number: string;
  title_en: string | null;
  body_en: string;
}

export interface SubstanceStatus {
  id: number;
  cas: string;
  substance_name: string;
  list_name: 'SVHC' | 'Annex_XVII' | 'Annex_XIV' | 'TSCA_Active';
  regulation_id: RegulationId;
  entry_date: string | null;
  restriction: string | null;
  source_url: string;
}

export interface Mrl {
  id: number;
  substance_cas: string;
  substance_name: string;
  commodity_code: string;
  commodity_name: string;
  jurisdiction_id: JurisdictionId;
  mrl_mg_per_kg: number | null;
  mrl_text: string | null;
  effective_date: string | null;
  source: '40_CFR_180' | 'CODEX' | 'EU_PPDB';
  source_url: string;
}

export interface PesticideActive {
  id: number;
  cas: string;
  name: string;
  jurisdiction_id: JurisdictionId;
  approval_status: 'approved' | 'not_approved' | 'under_review' | 'expired';
  approval_date: string | null;
  expiry_date: string | null;
  source: 'EU_PPDB' | 'EPA_PPLS' | 'CODEX';
  source_url: string;
}
