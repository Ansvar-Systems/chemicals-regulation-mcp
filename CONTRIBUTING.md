# Contributing

Thank you for your interest in contributing to chemicals-regulation-mcp.

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/YOUR_USERNAME/chemicals-regulation-mcp.git`
3. Install dependencies: `npm install`
4. Run tests: `npm test`
5. Create a feature branch: `git checkout -b feat/your-feature`

## Development Workflow

1. Write a failing test first
2. Implement the feature or fix
3. Run `npm run lint && npm run typecheck && npm test`
4. Commit with a descriptive message following [Conventional Commits](https://www.conventionalcommits.org/)
5. Push and open a PR against `main`

## Code Standards

- TypeScript strict mode with `noUncheckedIndexedAccess`
- ESLint v9 flat config
- All tool functions follow the pattern: Zod input validation, DB query, citation + meta envelope
- Every tool must have at least 3 test assertions

## Adding a New Regulation

1. Add the regulation ID to `src/types.ts` `REGULATIONS` const
2. Add a manifest entry in `scripts/regulations-manifest.ts`
3. Create a parser/ingestion script in `scripts/`
4. Create an abbreviated test fixture in `tests/fixtures/`
5. Create a guide file in `data/guides/`
6. Wire into `scripts/build-db.ts`
7. Run the full test suite

## Adding a New Tool

1. Create `src/tools/your_tool.ts` following the existing pattern
2. Create `tests/unit/tools/your_tool.test.ts`
3. Register in `src/server.ts` `TOOL_REGISTRY`
4. Document in `TOOLS.md`
5. Update `sources.json` tool count in `about.ts`

## Reporting Issues

Use [GitHub Issues](https://github.com/Ansvar-Systems/chemicals-regulation-mcp/issues).
