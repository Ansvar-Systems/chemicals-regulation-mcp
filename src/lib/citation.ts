import type { Citation } from '../meta-envelope.js';
import type { Regulation, Article } from '../types.js';

export function citeRegulation(reg: Regulation): Citation {
  return {
    canonical_ref: reg.id,
    display_text: `${reg.title_en} (${reg.official_id})`,
    aliases: [reg.official_id],
    source_url: reg.source_url,
    // Use list_regulations as the verification handle. Pointing at get_article
    // with article: '1' breaks for regulations whose articles aren't numbered '1'
    // (e.g. TSCA uses § 720.1 style, 40 CFR 180 uses § 180.3 style — these get
    // ingested with their actual section IDs, not 'Article 1'). list_regulations
    // filtered by the jurisdiction always returns this regulation
    // as one of its results, regardless of how its articles are numbered.
    lookup: {
      tool: 'list_regulations',
      args: { jurisdiction: reg.jurisdiction_id },
    },
  };
}

export function citeArticle(reg: Regulation, article: Article): Citation {
  return {
    canonical_ref: `${reg.id} Article ${article.article_number}`,
    display_text: `${reg.id} Article ${article.article_number}${article.title_en ? ` — ${article.title_en}` : ''}`,
    source_url: reg.source_url,
    lookup: {
      tool: 'get_article',
      args: { regulation: reg.id, article: article.article_number },
    },
  };
}
