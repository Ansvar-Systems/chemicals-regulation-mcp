# Tools — chemicals-regulation-mcp

19 tools across 3 categories: general regulatory (10), pesticide cross-jurisdictional (5), and meta (4).

## General Regulatory Tools

### `list_regulations`
List all regulations in the database, optionally filtered by jurisdiction.
- **Input:** `{ jurisdiction?: string }`
- **Returns:** Array of regulation objects with `_citation` per item

### `check_applicability`
Check which regulations apply to a given substance, product type, or activity.
- **Input:** `{ substance?: string, product_type?: string, activity?: string, jurisdiction?: string }`
- **Returns:** Array of `{ regulation_id, applies, reason }` with `_citation` per item

### `get_article`
Retrieve a specific article from a regulation.
- **Input:** `{ regulation: string, article: string }`
- **Returns:** Article object with `_citation`

### `get_recital`
Retrieve a specific recital from a regulation.
- **Input:** `{ regulation: string, recital: number }`
- **Returns:** Recital object with `_citation`

### `get_definitions`
Get definitions from a regulation, optionally filtered to a single term.
- **Input:** `{ regulation: string, term?: string }`
- **Returns:** Array of definitions (or single definition) with `_citation`

### `search_regulations`
Full-text search across all regulation articles using FTS5.
- **Input:** `{ query: string, jurisdiction?: string, regulation?: string, limit?: number }`
- **Returns:** Array of `{ regulation_id, article_number, title_en, snippet }` with `_citation` per item

### `check_substance_status`
Check a substance's regulatory status across SVHC, Annex XVII, and Annex XIV lists.
- **Input:** `{ cas: string, regulation?: string }`
- **Returns:** `{ cas, substance_name, statuses[], status_summary }` with `_citation`

### `compare_jurisdictions`
Compare how a substance or topic is regulated across EU, US, UK, KR, and international frameworks.
- **Input:** `{ topic_or_substance: string }`
- **Returns:** Array of `{ jurisdiction_id, regulation_id, status, summary }` with `_citation` per item

### `get_evidence_requirements`
Get the evidence/documentation requirements for a specific regulatory process.
- **Input:** `{ regulation: string, topic: string }`
- **Returns:** `{ required_documents[], procedure, article_refs[] }` with `_citation`

### `map_controls`
Map a substance across regulatory framework lists (SVHC to Annex XVII, etc.).
- **Input:** `{ query: string, framework_to?: string }`
- **Returns:** Array of cross-list mappings with `_citation` per item

## Pesticide Cross-Jurisdictional Tools

### `lookup_pesticide_active_substance`
Look up a pesticide active substance across US EPA, Codex, and EU (link-out).
- **Input:** `{ name_or_cas: string }`
- **Returns:** Array of `{ jurisdiction_id, status, name, cas, source }` with `_citation` per item

### `get_mrl`
Get a single Maximum Residue Limit for a substance/commodity/jurisdiction combination.
- **Input:** `{ substance: string, commodity: string, jurisdiction: 'US' | 'Codex' | 'EU' }`
- **Returns:** MRL object with `_citation` (EU returns link-out to eu-pesticide-mcp)

### `compare_mrls`
Compare MRLs for a substance/commodity across US, Codex, and EU.
- **Input:** `{ substance: string, commodity: string }`
- **Returns:** Array of `{ jurisdiction, mrl_mg_per_kg, source }` with `_citation` per item

### `search_mrls`
Full-text search across MRL entries.
- **Input:** `{ query: string, jurisdiction?: string, limit?: number }`
- **Returns:** Array of MRL objects with `_citation` per item

### `list_commodities`
List commodity codes for a jurisdiction.
- **Input:** `{ jurisdiction?: string }`
- **Returns:** Array of `{ code, name, jurisdiction_id, parent_code }` with `_citation` per item

## Meta Tools

### `list_sources`
List all 15 data sources with authority, URL, format, and update frequency.
- **Input:** `{}`
- **Returns:** Array of source descriptions with `_citation` per item

### `check_data_freshness`
Check staleness of each data source against expected update cadence.
- **Input:** `{}`
- **Returns:** `{ sources[], overall_stale }` with `_meta`

### `about`
Return MCP identity, version, coverage summary, and tool/source counts.
- **Input:** `{}`
- **Returns:** Identity object with `_meta`

### `get_regulation_guide`
Get a structured analysis guide for a regulation (quick or full detail).
- **Input:** `{ regulation: string, detail_level?: 'quick' | 'full' }`
- **Returns:** Guide content or fallback with suggested tools
