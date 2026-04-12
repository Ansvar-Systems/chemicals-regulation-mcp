import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { here } from '../../helpers/paths.js';
import { parseClml } from '../../../src/lib/clml.js';

const __dirname = here(import.meta.url);
const FIXTURE = readFileSync(
  join(__dirname, '../../fixtures/uk-legislation-abbrev.xml'),
  'utf-8',
);

describe('parseClml', () => {
  const parsed = parseClml(FIXTURE);

  it('extracts articles from P1group/P1 elements', () => {
    expect(parsed.articles.length).toBeGreaterThanOrEqual(4);
  });

  it('uses Pnumber as article_number', () => {
    const nums = parsed.articles.map((a) => a.article_number);
    expect(nums).toContain('1');
    expect(nums).toContain('3');
  });

  it('uses P1group Title as article title', () => {
    const art1 = parsed.articles.find((a) => a.article_number === '1');
    expect(art1?.title_en).toBe('Citation, commencement and extent');
  });

  it('sets parent_path from Part structure', () => {
    const art3 = parsed.articles.find((a) => a.article_number === '3');
    expect(art3?.parent_path).toContain('Part 2');
  });

  it('extracts definitions from Interpretation articles', () => {
    expect(parsed.definitions.length).toBeGreaterThanOrEqual(1);
    const terms = parsed.definitions.map((d) => d.term);
    expect(terms).toContain('UK REACH');
  });

  it('extracts Schedule content with prefixed article_number and parent_path', () => {
    const scheduleArticles = parsed.articles.filter(
      (a) => a.parent_path?.includes('Schedule 1'),
    );
    expect(scheduleArticles.length).toBeGreaterThanOrEqual(1);
    // Schedule articles get "Sch1." prefix to avoid UNIQUE clashes
    expect(scheduleArticles[0]?.article_number).toMatch(/^Sch1\./);
  });
});
