import type Database from 'better-sqlite3';
import { listRegulations } from './tools/list_regulations.js';
import { checkApplicability } from './tools/check_applicability.js';
import { getArticle } from './tools/get_article.js';
import { getRecital } from './tools/get_recital.js';
import { getDefinitions } from './tools/get_definitions.js';
import { searchRegulations } from './tools/search_regulations.js';
import { checkSubstanceStatus } from './tools/check_substance_status.js';
import { compareJurisdictions } from './tools/compare_jurisdictions.js';
import { getEvidenceRequirements } from './tools/get_evidence_requirements.js';
import { mapControls } from './tools/map_controls.js';
import { lookupPesticideActiveSubstance } from './tools/lookup_pesticide_active_substance.js';
import { getMrl } from './tools/get_mrl.js';
import { compareMrls } from './tools/compare_mrls.js';
import { searchMrls } from './tools/search_mrls.js';
import { listCommodities } from './tools/list_commodities.js';
import { listSources } from './tools/list_sources.js';
import { checkDataFreshness } from './tools/check_data_freshness.js';
import { about } from './tools/about.js';
import { getRegulationGuide } from './tools/get_regulation_guide.js';

export interface BuildServerOptions {
  db: Database.Database;
}

export interface ChemicalsRegulationServer {
  listToolNames(): string[];
  callTool(name: string, input: unknown): Promise<unknown>;
}

type ToolHandler = (db: Database.Database, input: unknown) => unknown;

const TOOL_REGISTRY: Record<string, ToolHandler> = {
  list_regulations: listRegulations,
  check_applicability: checkApplicability,
  get_article: getArticle,
  get_recital: getRecital,
  get_definitions: getDefinitions,
  search_regulations: searchRegulations,
  check_substance_status: checkSubstanceStatus,
  compare_jurisdictions: compareJurisdictions,
  get_evidence_requirements: getEvidenceRequirements,
  map_controls: mapControls,
  lookup_pesticide_active_substance: lookupPesticideActiveSubstance,
  get_mrl: getMrl,
  compare_mrls: compareMrls,
  search_mrls: searchMrls,
  list_commodities: listCommodities,
  list_sources: listSources,
  check_data_freshness: checkDataFreshness,
  about,
  get_regulation_guide: getRegulationGuide,
};

export function buildServer(opts: BuildServerOptions): ChemicalsRegulationServer {
  const { db } = opts;
  return {
    listToolNames(): string[] {
      return Object.keys(TOOL_REGISTRY);
    },
    async callTool(name: string, input: unknown): Promise<unknown> {
      const handler = TOOL_REGISTRY[name];
      if (!handler) throw new Error(`Unknown tool: ${name}`);
      return handler(db, input);
    },
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  // Runtime entry point — wires stdio + HTTP transports via @modelcontextprotocol/sdk.
  // Transport wiring is done in Task 66; this placeholder lets `npm start` not crash.
  console.log('chemicals-regulation-mcp placeholder — transport wiring in Task 66');
}
