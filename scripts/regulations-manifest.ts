import type { RegulationId, JurisdictionId } from '../src/types.js';

export interface RegulationManifestEntry {
  id: RegulationId;
  official_id: string;
  jurisdiction_id: JurisdictionId;
  title_en: string;
  summary_en: string;
  source: 'EUR_LEX' | 'ECFR' | 'UK_LEGISLATION' | 'KR_MOE' | 'UNECE' | 'CODEX';
  source_url: string;
  akn_url?: string;
  in_force_date: string;
  effective_date: string;
}

export const REGULATIONS_MANIFEST: RegulationManifestEntry[] = [
  {
    id: 'REACH',
    official_id: 'Reg (EC) 1907/2006',
    jurisdiction_id: 'EU',
    title_en: 'REACH — Registration, Evaluation, Authorisation and Restriction of Chemicals',
    summary_en:
      'EU framework for chemicals regulation covering registration, evaluation, authorisation, and restriction.',
    source: 'EUR_LEX',
    source_url: 'https://eur-lex.europa.eu/eli/reg/2006/1907',
    akn_url: 'https://eur-lex.europa.eu/eli/reg/2006/1907/oj/eng/akn',
    in_force_date: '2007-06-01',
    effective_date: '2008-06-01',
  },
  {
    id: 'CLP',
    official_id: 'Reg (EC) 1272/2008',
    jurisdiction_id: 'EU',
    title_en: 'CLP — Classification, Labelling and Packaging of substances and mixtures',
    summary_en: 'EU implementation of UN GHS for chemical classification and labelling.',
    source: 'EUR_LEX',
    source_url: 'https://eur-lex.europa.eu/eli/reg/2008/1272',
    akn_url: 'https://eur-lex.europa.eu/eli/reg/2008/1272/oj/eng/akn',
    in_force_date: '2009-01-20',
    effective_date: '2010-12-01',
  },
  {
    id: 'POPs',
    official_id: 'Reg (EU) 2019/1021',
    jurisdiction_id: 'EU',
    title_en: 'POPs — Persistent Organic Pollutants Regulation',
    summary_en: 'EU implementation of the Stockholm Convention on Persistent Organic Pollutants.',
    source: 'EUR_LEX',
    source_url: 'https://eur-lex.europa.eu/eli/reg/2019/1021',
    akn_url: 'https://eur-lex.europa.eu/eli/reg/2019/1021/oj/eng/akn',
    in_force_date: '2019-07-15',
    effective_date: '2019-07-15',
  },
  {
    id: 'RoHS',
    official_id: 'Directive 2011/65/EU',
    jurisdiction_id: 'EU',
    title_en: 'RoHS 2 — Restriction of Hazardous Substances in electrical and electronic equipment',
    summary_en: 'EU directive restricting hazardous substances in electrical and electronic equipment.',
    source: 'EUR_LEX',
    source_url: 'https://eur-lex.europa.eu/eli/dir/2011/65',
    akn_url: 'https://eur-lex.europa.eu/eli/dir/2011/65/oj/eng/akn',
    in_force_date: '2011-07-21',
    effective_date: '2013-01-02',
  },
  {
    id: 'ELV',
    official_id: 'Directive 2000/53/EC',
    jurisdiction_id: 'EU',
    title_en: 'ELV — End-of-Life Vehicles Directive',
    summary_en: 'EU directive on end-of-life vehicles including heavy-metal restrictions in Annex II.',
    source: 'EUR_LEX',
    source_url: 'https://eur-lex.europa.eu/eli/dir/2000/53',
    akn_url: 'https://eur-lex.europa.eu/eli/dir/2000/53/oj/eng/akn',
    in_force_date: '2000-10-21',
    effective_date: '2002-07-01',
  },
  {
    id: 'TSCA',
    official_id: '15 USC Chapter 53',
    jurisdiction_id: 'US',
    title_en: 'TSCA — Toxic Substances Control Act',
    summary_en: 'US framework for regulating existing and new industrial chemicals.',
    source: 'ECFR',
    source_url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-R',
    in_force_date: '1976-10-11',
    effective_date: '1977-01-01',
  },
  {
    id: 'UK_REACH',
    official_id: 'SI 2019/758',
    jurisdiction_id: 'UK',
    title_en: 'UK REACH — Chemicals (Health and Safety) and GMOs (Contained Use) Regulations 2019',
    summary_en: 'Post-Brexit UK standalone chemicals regulation derived from REACH.',
    source: 'UK_LEGISLATION',
    source_url: 'https://www.legislation.gov.uk/uksi/2019/758',
    in_force_date: '2021-01-01',
    effective_date: '2021-01-01',
  },
  {
    id: 'K_REACH',
    official_id: 'Act No. 17326',
    jurisdiction_id: 'KR',
    title_en: 'K-REACH — Act on Registration, Evaluation, Etc. of Chemical Substances',
    summary_en: 'Korean framework for registration and evaluation of chemicals.',
    source: 'KR_MOE',
    source_url: 'https://www.me.go.kr/eng/web/board/list.do?menuId=21',
    in_force_date: '2015-01-01',
    effective_date: '2015-01-01',
  },
  {
    id: '40_CFR_180',
    official_id: '40 CFR Part 180',
    jurisdiction_id: 'US',
    title_en: '40 CFR 180 — Tolerances and Exemptions for Pesticide Chemical Residues in Food',
    summary_en: 'EPA tolerances for pesticide residues in or on food.',
    source: 'ECFR',
    source_url: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-E/part-180',
    in_force_date: '1972-01-01',
    effective_date: '1972-01-01',
  },
  {
    id: 'UNECE_GHS',
    official_id: 'ST/SG/AC.10/30/Rev.10',
    jurisdiction_id: 'INTL',
    title_en: 'UNECE GHS — Globally Harmonized System of Classification and Labelling of Chemicals (Purple Book)',
    summary_en: 'International standard for chemical hazard classification and communication, implemented via CLP (EU), OSHA HCS (US), and national laws worldwide.',
    source: 'UNECE',
    source_url: 'https://unece.org/transport/standards/transport/dangerous-goods/ghs-rev10-2023',
    in_force_date: '2003-07-01',
    effective_date: '2023-01-01',
  },
  {
    id: 'CODEX_MRL',
    official_id: 'Codex Alimentarius MRL framework',
    jurisdiction_id: 'INTL',
    title_en: 'Codex Alimentarius — Maximum Residue Limits for Pesticides',
    summary_en: 'International pesticide MRL standards set by the Codex Alimentarius Commission.',
    source: 'CODEX',
    source_url: 'https://www.fao.org/fao-who-codexalimentarius/codex-texts/dbs/pestres/en/',
    in_force_date: '1963-11-01',
    effective_date: '1963-11-01',
  },
];
