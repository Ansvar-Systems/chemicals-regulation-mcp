-- chemicals-regulation-mcp schema
-- Follows eu-regulations-mcp pattern: regulations → articles/recitals/definitions/annex_entries
-- Plus domain extensions: substance_statuses, pesticide_actives, mrls, commodities

PRAGMA journal_mode = DELETE;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS db_metadata (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS jurisdictions (
  id         TEXT PRIMARY KEY,       -- 'EU', 'US', 'UK', 'KR', 'INTL'
  name       TEXT NOT NULL,
  region     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS regulations (
  id              TEXT PRIMARY KEY,        -- 'REACH', 'CLP', 'TSCA', ...
  official_id     TEXT NOT NULL,           -- 'Reg 1907/2006', '15 USC Ch 53', ...
  jurisdiction_id TEXT NOT NULL REFERENCES jurisdictions(id),
  title_en        TEXT NOT NULL,
  summary_en      TEXT,
  in_force_date   TEXT,                    -- ISO date
  effective_date  TEXT,                    -- ISO date
  source_url      TEXT NOT NULL,
  source_version  TEXT NOT NULL,           -- consolidation date or amendment id
  last_refreshed  TEXT NOT NULL            -- ISO datetime
);

CREATE INDEX IF NOT EXISTS idx_regulations_jurisdiction
  ON regulations(jurisdiction_id);

CREATE TABLE IF NOT EXISTS articles (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  regulation_id  TEXT NOT NULL REFERENCES regulations(id),
  article_number TEXT NOT NULL,            -- '1', '57', 'Annex XIV', '180.3'
  title_en       TEXT,
  body_en        TEXT NOT NULL,
  parent_path    TEXT,                     -- e.g. 'Title II > Chapter 1'
  UNIQUE(regulation_id, article_number)
);

CREATE VIRTUAL TABLE IF NOT EXISTS articles_fts USING fts5(
  article_number UNINDEXED,
  regulation_id UNINDEXED,
  title_en,
  body_en,
  content='articles',
  content_rowid='id'
);

CREATE TRIGGER IF NOT EXISTS articles_ai AFTER INSERT ON articles BEGIN
  INSERT INTO articles_fts(rowid, article_number, regulation_id, title_en, body_en)
  VALUES (new.id, new.article_number, new.regulation_id, new.title_en, new.body_en);
END;
CREATE TRIGGER IF NOT EXISTS articles_ad AFTER DELETE ON articles BEGIN
  INSERT INTO articles_fts(articles_fts, rowid, article_number, regulation_id, title_en, body_en)
  VALUES ('delete', old.id, old.article_number, old.regulation_id, old.title_en, old.body_en);
END;
CREATE TRIGGER IF NOT EXISTS articles_au AFTER UPDATE ON articles BEGIN
  INSERT INTO articles_fts(articles_fts, rowid, article_number, regulation_id, title_en, body_en)
  VALUES ('delete', old.id, old.article_number, old.regulation_id, old.title_en, old.body_en);
  INSERT INTO articles_fts(rowid, article_number, regulation_id, title_en, body_en)
  VALUES (new.id, new.article_number, new.regulation_id, new.title_en, new.body_en);
END;

CREATE TABLE IF NOT EXISTS recitals (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  regulation_id  TEXT NOT NULL REFERENCES regulations(id),
  recital_number INTEGER NOT NULL,
  body_en        TEXT NOT NULL,
  UNIQUE(regulation_id, recital_number)
);

CREATE TABLE IF NOT EXISTS definitions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  regulation_id TEXT NOT NULL REFERENCES regulations(id),
  term          TEXT NOT NULL,
  definition_en TEXT NOT NULL,
  UNIQUE(regulation_id, term)
);

CREATE TABLE IF NOT EXISTS annex_entries (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  regulation_id  TEXT NOT NULL REFERENCES regulations(id),
  annex          TEXT NOT NULL,            -- 'XVII', 'XIV', 'II'
  entry_number   TEXT NOT NULL,
  title_en       TEXT,
  body_en        TEXT NOT NULL,
  UNIQUE(regulation_id, annex, entry_number)
);

CREATE TABLE IF NOT EXISTS substance_statuses (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  cas            TEXT NOT NULL,
  substance_name TEXT NOT NULL,
  list_name      TEXT NOT NULL,            -- 'SVHC', 'Annex_XVII', 'Annex_XIV', 'TSCA_Active'
  regulation_id  TEXT NOT NULL REFERENCES regulations(id),
  entry_date     TEXT,
  restriction    TEXT,
  source_url     TEXT NOT NULL,
  UNIQUE(cas, list_name)
);

CREATE INDEX IF NOT EXISTS idx_substance_statuses_cas
  ON substance_statuses(cas);

CREATE TABLE IF NOT EXISTS pesticide_actives (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  cas             TEXT NOT NULL,
  name            TEXT NOT NULL,
  jurisdiction_id TEXT NOT NULL REFERENCES jurisdictions(id),
  approval_status TEXT NOT NULL,           -- 'approved', 'not_approved', 'under_review', 'expired'
  approval_date   TEXT,
  expiry_date     TEXT,
  source          TEXT NOT NULL,           -- 'EU_PPDB', 'EPA_PPLS', 'CODEX'
  source_url      TEXT NOT NULL,
  UNIQUE(cas, jurisdiction_id)
);

CREATE INDEX IF NOT EXISTS idx_pesticide_actives_cas
  ON pesticide_actives(cas);

CREATE TABLE IF NOT EXISTS commodities (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  code            TEXT NOT NULL,           -- EPA raw agricultural commodity / Codex code
  name            TEXT NOT NULL,
  jurisdiction_id TEXT NOT NULL REFERENCES jurisdictions(id),
  parent_code     TEXT,
  UNIQUE(jurisdiction_id, code)
);

CREATE TABLE IF NOT EXISTS mrls (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  substance_cas      TEXT NOT NULL,
  substance_name     TEXT NOT NULL,
  commodity_code     TEXT NOT NULL,
  commodity_name     TEXT NOT NULL,
  jurisdiction_id    TEXT NOT NULL REFERENCES jurisdictions(id),
  mrl_mg_per_kg      REAL,                 -- null if "LOD" or "not established"
  mrl_text           TEXT,                 -- raw source text
  effective_date     TEXT,
  source             TEXT NOT NULL,        -- '40_CFR_180', 'CODEX', 'EU_PPDB'
  source_url         TEXT NOT NULL,
  UNIQUE(substance_cas, commodity_code, jurisdiction_id)
);

CREATE INDEX IF NOT EXISTS idx_mrls_substance
  ON mrls(substance_cas);
CREATE INDEX IF NOT EXISTS idx_mrls_commodity
  ON mrls(commodity_code);

CREATE VIRTUAL TABLE IF NOT EXISTS mrls_fts USING fts5(
  substance_name,
  commodity_name,
  content='mrls',
  content_rowid='id'
);

CREATE TRIGGER IF NOT EXISTS mrls_ai AFTER INSERT ON mrls BEGIN
  INSERT INTO mrls_fts(rowid, substance_name, commodity_name)
  VALUES (new.id, new.substance_name, new.commodity_name);
END;
CREATE TRIGGER IF NOT EXISTS mrls_ad AFTER DELETE ON mrls BEGIN
  INSERT INTO mrls_fts(mrls_fts, rowid, substance_name, commodity_name)
  VALUES ('delete', old.id, old.substance_name, old.commodity_name);
END;
CREATE TRIGGER IF NOT EXISTS mrls_au AFTER UPDATE ON mrls BEGIN
  INSERT INTO mrls_fts(mrls_fts, rowid, substance_name, commodity_name)
  VALUES ('delete', old.id, old.substance_name, old.commodity_name);
  INSERT INTO mrls_fts(rowid, substance_name, commodity_name)
  VALUES (new.id, new.substance_name, new.commodity_name);
END;

CREATE TABLE IF NOT EXISTS evidence_requirements (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  regulation_id TEXT NOT NULL REFERENCES regulations(id),
  topic         TEXT NOT NULL,
  summary       TEXT NOT NULL,
  required_documents TEXT NOT NULL,  -- JSON array
  procedure     TEXT NOT NULL,
  article_refs  TEXT,                 -- JSON array of article numbers
  UNIQUE(regulation_id, topic)
);
