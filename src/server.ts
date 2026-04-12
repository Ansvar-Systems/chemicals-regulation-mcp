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
    const { ListToolsRequestSchema, CallToolRequestSchema } = await import('@modelcontextprotocol/sdk/types.js');
    const { openDatabase } = await import('./db.js');

    const db = openDatabase();
    const handlers = buildServer({ db });

    const server = new Server(
      { name: 'chemicals-regulation-mcp', version: '0.1.0' },
      { capabilities: { tools: {} } },
    );

    server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: handlers.listToolNames().map((name) => ({
        name,
        description: `chemicals-regulation-mcp tool: ${name}`,
        inputSchema: { type: 'object' as const },
      })),
    }));

    server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const result = await handlers.callTool(
        request.params.name,
        request.params.arguments ?? {},
      );
      if (result && typeof result === 'object' && 'isError' in result) {
        return result as { content: Array<{ type: string; text: string }>; isError: boolean };
      }
      return {
        content: [{ type: 'text' as const, text: JSON.stringify(result) }],
      };
    });

    const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 0;
    if (port > 0) {
      // HTTP transport for Docker / remote deployment
      // Per-session pattern: each initialize creates a new Server + Transport pair.
      const { StreamableHTTPServerTransport } = await import('@modelcontextprotocol/sdk/server/streamableHttp.js');
      const { createServer } = await import('node:http');
      const { randomUUID } = await import('node:crypto');

      const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      const sessions = new Map<string, InstanceType<typeof StreamableHTTPServerTransport>>();

      const { Server: McpServer } = await import('@modelcontextprotocol/sdk/server/index.js');

      function createMcpServer() {
        const s = new McpServer(
          { name: 'chemicals-regulation-mcp', version: '0.1.0' },
          { capabilities: { tools: {} } },
        );
        s.setRequestHandler(ListToolsRequestSchema, async () => ({
          tools: handlers.listToolNames().map((name) => ({
            name,
            description: `chemicals-regulation-mcp tool: ${name}`,
            inputSchema: { type: 'object' as const },
          })),
        }));
        s.setRequestHandler(CallToolRequestSchema, async (request) => {
          const result = await handlers.callTool(request.params.name, request.params.arguments ?? {});
          if (result && typeof result === 'object' && 'isError' in result) {
            return result as { content: Array<{ type: string; text: string }>; isError: boolean };
          }
          return { content: [{ type: 'text' as const, text: JSON.stringify(result) }] };
        });
        return s;
      }

      const httpServer = createServer(async (req, res) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, mcp-session-id');
        res.setHeader('Access-Control-Expose-Headers', 'mcp-session-id');

        if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

        const url = new URL(req.url ?? '/', `http://localhost:${port}`);

        if (url.pathname === '/health') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ status: 'ok', server: 'chemicals-regulation-mcp', version: '0.1.0' }));
          return;
        }

        if (url.pathname === '/mcp' || url.pathname === '/') {
          const sessionId = (() => {
            const raw = req.headers['mcp-session-id'] as string | undefined;
            return raw && UUID_RE.test(raw) ? raw : undefined;
          })();

          if (sessionId && sessions.has(sessionId)) {
            await sessions.get(sessionId)!.handleRequest(req, res);
            return;
          }

          if (req.method === 'POST') {
            const newId = randomUUID();
            const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: () => newId });
            sessions.set(newId, transport);
            transport.onclose = () => { sessions.delete(newId); };
            const s = createMcpServer();
            await s.connect(transport);
            await transport.handleRequest(req, res);
            return;
          }

          if (req.method === 'GET') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ name: 'chemicals-regulation-mcp', version: '0.1.0', transport: 'streamable-http' }));
            return;
          }
        }

        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found' }));
      });

      httpServer.listen(port, () => {
        console.log(`chemicals-regulation-mcp listening on port ${port}`);
      });
    } else {
      // Stdio transport for local / CLI usage
      const { StdioServerTransport } = await import('@modelcontextprotocol/sdk/server/stdio.js');
      const transport = new StdioServerTransport();
      await server.connect(transport);
    }
  })();
}
