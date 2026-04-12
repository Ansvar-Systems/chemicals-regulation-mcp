# Chemicals Regulation MCP Server

**Cross-jurisdictional chemicals regulation for the AI age.**

[![npm version](https://badge.fury.io/js/@ansvar%2Fchemicals-regulation-mcp.svg)](https://www.npmjs.com/package/@ansvar/chemicals-regulation-mcp)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![CI](https://github.com/Ansvar-Systems/chemicals-regulation-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/Ansvar-Systems/chemicals-regulation-mcp/actions/workflows/ci.yml)

Query **10 chemicals regulations** across 5 jurisdictions (EU, US, UK, Korea, International) -- REACH, CLP, TSCA, GHS, RoHS, ELV, POPs, UK REACH, K-REACH, and 40 CFR 180 -- plus ECHA substance lists, pesticide MRLs, and cross-jurisdictional comparison tools.

Built by [Ansvar Systems](https://ansvar.eu)

---

## Why This Exists

Chemicals compliance spans dozens of regulations across multiple jurisdictions. Whether you're:
- A **compliance officer** checking if a substance is SVHC-listed under REACH
- A **regulatory affairs manager** comparing MRL tolerances between US EPA and Codex
- A **product engineer** checking RoHS/ELV restrictions for electronics or vehicles
- A **trade professional** verifying pesticide tolerances for import/export

...you need a single interface that spans all frameworks. This MCP server provides 19 tools covering regulatory text lookup, substance status checks, MRL comparison, and cross-jurisdictional analysis.

---

## Quick Start

### Use Remotely (No Install Needed)

**Endpoint:** `https://mcp.ansvar.eu/chemicals-regulation/mcp`

| Client | How to Connect |
|--------|---------------|
| **Claude Code** | `claude mcp add chemicals-regulation --transport http https://mcp.ansvar.eu/chemicals-regulation/mcp` |
| **Claude Desktop** | Add to config (see below) |

### Claude Desktop Configuration

```json
{
  "mcpServers": {
    "chemicals-regulation": {
      "url": "https://mcp.ansvar.eu/chemicals-regulation/mcp"
    }
  }
}
```

### Install via npm (Local)

```bash
npm install -g @ansvar/chemicals-regulation-mcp
chemicals-regulation-mcp
```

### Run via Docker

```bash
docker run -p 3000:3000 ghcr.io/ansvar-systems/chemicals-regulation-mcp:latest
```

---

## What's Inside

### Regulations (10)

| Regulation | Jurisdiction | Source |
|------------|-------------|--------|
| REACH (Reg 1907/2006) | EU | EUR-Lex Akoma Ntoso |
| CLP (Reg 1272/2008) | EU | EUR-Lex Akoma Ntoso |
| POPs (Reg 2019/1021) | EU | EUR-Lex Akoma Ntoso |
| RoHS 2 (Directive 2011/65/EU) | EU | EUR-Lex Akoma Ntoso |
| ELV (Directive 2000/53/EC) | EU | EUR-Lex Akoma Ntoso |
| TSCA (40 CFR Parts 700-799) | US | eCFR JSON API |
| 40 CFR Part 180 (Pesticide Tolerances) | US | eCFR JSON API |
| UK REACH (SI 2019/758) | UK | legislation.gov.uk CLML |
| K-REACH (Act No. 17326) | KR | Korean MoE HTML |
| UNECE GHS Purple Book (Rev.10) | International | Pre-extracted text |

### Substance Lists (3)

- SVHC Candidate List (ECHA)
- REACH Annex XVII Restrictions (ECHA)
- REACH Annex XIV Authorisation List (ECHA)

### Pesticide Data

- EPA PPLS active substance registrations (US)
- Codex Alimentarius MRLs (International)
- EPA 40 CFR 180 tolerances (US)
- EU pesticide data via link-out to `eu-pesticide-mcp`

### Tools (19)

See [TOOLS.md](TOOLS.md) for full documentation.

**General Regulatory (10):** `list_regulations`, `check_applicability`, `get_article`, `get_recital`, `get_definitions`, `search_regulations`, `check_substance_status`, `compare_jurisdictions`, `get_evidence_requirements`, `map_controls`

**Pesticide Cross-Jurisdictional (5):** `lookup_pesticide_active_substance`, `get_mrl`, `compare_mrls`, `search_mrls`, `list_commodities`

**Meta (4):** `list_sources`, `check_data_freshness`, `about`, `get_regulation_guide`

---

## Data Sources

All data is sourced from official government publications. See [sources.json](sources.json) for the full list with URLs, formats, and update frequencies.

---

## Development

```bash
git clone https://github.com/Ansvar-Systems/chemicals-regulation-mcp.git
cd chemicals-regulation-mcp
npm install
npm test          # 193 unit tests
npm run build:db  # Build the SQLite database
npm run build     # Compile TypeScript
npm start         # Start MCP server (stdio)
```

---

## License

Apache License 2.0. See [LICENSE](LICENSE).

---

## Links

- [TOOLS.md](TOOLS.md) -- All 19 tools documented
- [COVERAGE.md](COVERAGE.md) -- Data coverage and verification
- [DISCLAIMER.md](DISCLAIMER.md) -- Data accuracy and intended use
- [SECURITY.md](SECURITY.md) -- Security policy
- [CONTRIBUTING.md](CONTRIBUTING.md) -- How to contribute
