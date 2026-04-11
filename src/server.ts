import type Database from 'better-sqlite3';
import { listRegulations } from './tools/list_regulations.js';
import { getArticle } from './tools/get_article.js';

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
  get_article: getArticle,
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
