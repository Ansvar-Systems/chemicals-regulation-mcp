import { describe, it, expect } from 'vitest';
import {
  responseMeta,
  withCitation,
  withCitationPerItem,
  type Citation,
} from '../../src/meta-envelope.js';

describe('responseMeta', () => {
  it('includes disclaimer and data_age', () => {
    const m = responseMeta({ source_version: 'REACH-2026-03-01' });
    expect(m._meta.disclaimer).toContain('not professional advice');
    expect(m._meta.data_age).toMatch(/^\d{4}-\d{2}-\d{2}/);
    expect(m._meta.source_version).toBe('REACH-2026-03-01');
  });
});

describe('withCitation', () => {
  it('attaches a singleton _citation', () => {
    const cite: Citation = {
      canonical_ref: 'REACH Article 57',
      display_text: 'Article 57 of Reg 1907/2006 (REACH)',
      lookup: { tool: 'get_article', args: { regulation: 'REACH', article: '57' } },
    };
    const out = withCitation({ body: 'hello' }, cite);
    expect(out._citation.canonical_ref).toBe('REACH Article 57');
    expect(out._citation.lookup.tool).toBe('get_article');
  });
});

describe('withCitationPerItem', () => {
  it('attaches _citation to every item', () => {
    const items = [
      { article_number: '1' },
      { article_number: '2' },
    ];
    const out = withCitationPerItem(items, (it) => ({
      canonical_ref: `REACH Article ${it.article_number}`,
      display_text: `Article ${it.article_number}`,
      lookup: { tool: 'get_article', args: { regulation: 'REACH', article: it.article_number } },
    }));
    expect(out).toHaveLength(2);
    expect(out[0]._citation.canonical_ref).toBe('REACH Article 1');
    expect(out[1]._citation.canonical_ref).toBe('REACH Article 2');
  });
});
