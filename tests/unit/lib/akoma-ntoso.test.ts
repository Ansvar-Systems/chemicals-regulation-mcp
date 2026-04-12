import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { parseAkomaNtoso } from '../../../src/lib/akoma-ntoso.js';

const __dirname = here(import.meta.url);
const FIXTURE = readFileSync(
  join(__dirname, '../../fixtures/eurlex-reach-abbrev.xml'),
  'utf-8',
);

describe('parseAkomaNtoso', () => {
  const parsed = parseAkomaNtoso(FIXTURE);

  it('parses 2 recitals', () => {
    expect(parsed.recitals).toHaveLength(2);
    expect(parsed.recitals[0]).toMatchObject({
      recital_number: 1,
      body_en: expect.stringContaining('high level of protection'),
    });
  });

  it('parses 3 articles with full body text', () => {
    expect(parsed.articles).toHaveLength(3);
    const art57 = parsed.articles.find((a) => a.article_number === '57');
    expect(art57).toBeDefined();
    expect(art57!.title_en).toBe('Substances to be included in Annex XIV');
    expect(art57!.body_en).toContain('CMR category');
  });

  it('extracts definitions from Article 3', () => {
    expect(parsed.definitions.length).toBeGreaterThanOrEqual(2);
    const substance = parsed.definitions.find((d) => d.term === 'substance');
    expect(substance).toBeDefined();
    expect(substance!.definition_en).toContain('chemical element');
  });

  it('records the parent chapter path', () => {
    const art57 = parsed.articles.find((a) => a.article_number === '57')!;
    expect(art57.parent_path).toContain('Title VII');
  });
});

// Directive fixture test — verifies the recursive walker handles structures
// without chapter wrappers (RoHS Directive 2011/65/EU, ELV Directive 2000/53/EC).
const DIRECTIVE_FIXTURE = readFileSync(
  join(__dirname, '../../fixtures/eurlex-directive-shape-abbrev.xml'),
  'utf-8',
);

describe('parseAkomaNtoso (directive shape)', () => {
  const parsed = parseAkomaNtoso(DIRECTIVE_FIXTURE);

  it('parses articles directly under body (no chapter wrapper)', () => {
    expect(parsed.articles.length).toBeGreaterThan(0);
    const art1 = parsed.articles.find((a) => a.article_number === '1');
    expect(art1).toBeDefined();
    expect(art1!.title_en).toBe('Subject matter');
  });

  it('parses articles nested under title without chapter', () => {
    const art3 = parsed.articles.find((a) => a.article_number === '3');
    expect(art3).toBeDefined();
    expect(art3!.parent_path).toContain('Title I');
  });

  it('parses 3 articles total from the directive fixture', () => {
    expect(parsed.articles).toHaveLength(3);
  });
});
