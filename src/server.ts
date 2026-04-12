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
      if (!handler) {
        return {
          content: [{ type: 'text', text: `Unknown tool: ${name}` }],
          isError: true,
        };
      }
      try {
        return handler(db, input);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return {
          content: [{ type: 'text', text: message }],
          isError: true,
        };
      }
    },
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  (async () => {
    const { Server } = await import('@modelcontextprotocol/sdk/server/index.js');
    const { StdioServerTransport } = await import('@modelcontextprotocol/sdk/server/stdio.js');
    const { openDatabase } = await import('./db.js');

    const db = openDatabase();
    const handlers = buildServer({ db });

    const server = new Server(
      { name: 'chemicals-regulation-mcp', version: '0.1.0' },
      { capabilities: { tools: {} } },
    );

    server.setRequestHandler(
      { method: 'tools/list' } as never,
      async () => ({
        tools: handlers.listToolNames().map((name) => ({
          name,
          description: `chemicals-regulation-mcp tool: ${name}`,
          inputSchema: { type: 'object' as const },
        })),
      }),
    );

    server.setRequestHandler(
      { method: 'tools/call' } as never,
      async (request: { params: { name: string; arguments?: unknown } }) => {
        const result = await handlers.callTool(
          request.params.name,
          request.params.arguments ?? {},
        );
        // If the result is already an MCP error response, return as-is
        if (result && typeof result === 'object' && 'isError' in result) {
          return result;
        }
        return {
          content: [{ type: 'text', text: JSON.stringify(result) }],
        };
      },
    );

    const transport = new StdioServerTransport();
    await server.connect(transport);
  })();
}
