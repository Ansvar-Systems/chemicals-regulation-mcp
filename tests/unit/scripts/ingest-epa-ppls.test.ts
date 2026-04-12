import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { ingestEpaPpls } from '../../../scripts/ingest-epa-ppls.js';

const __dirname = here(import.meta.url);
const SCHEMA = readFileSync(join(__dirname, '../../../scripts/schema.sql'), 'utf-8');
const FIXTURE = JSON.parse(
  readFileSync(join(__dirname, '../../fixtures/epa-ppls-abbrev.json'), 'utf-8'),
);

describe('ingestEpaPpls', () => {
  let db: Database.Database;
  beforeAll(() => {
    db = new Database(':memory:');
    db.exec(SCHEMA);
    db.prepare("INSERT INTO jurisdictions (id, name, region) VALUES ('US','United States','North America')").run();
    ingestEpaPpls(db, { actives: FIXTURE.actives, source_url: FIXTURE.source_url });
  });
  afterAll(() => db.close());

  it('inserts 3 US active substances', () => {
    const row = db
      .prepare("SELECT COUNT(*) AS n FROM pesticide_actives WHERE jurisdiction_id='US'")
      .get() as { n: number };
    expect(row.n).toBe(3);
  });

  it('preserves approval_status and expiry_date', () => {
    const row = db
      .prepare("SELECT approval_status, expiry_date FROM pesticide_actives WHERE cas='2921-88-2'")
      .get() as { approval_status: string; expiry_date: string | null };
    expect(row.approval_status).toBe('not_approved');
    expect(row.expiry_date).toBe('2022-02-28');
  });

  it('stores source as EPA_PPLS', () => {
    const row = db
      .prepare("SELECT source FROM pesticide_actives WHERE cas='1071-83-6'")
      .get() as { source: string };
    expect(row.source).toBe('EPA_PPLS');
  });

  it('stores approval_date for approved substances', () => {
    const row = db
      .prepare("SELECT approval_date FROM pesticide_actives WHERE cas='1071-83-6'")
      .get() as { approval_date: string };
    expect(row.approval_date).toBe('1974-01-01');
  });
});
