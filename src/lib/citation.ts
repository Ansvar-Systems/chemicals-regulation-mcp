import type { Citation } from '../meta-envelope.js';
import type { Regulation, Article } from '../types.js';

export function citeRegulation(reg: Regulation): Citation {
  return {
    canonical_ref: reg.id,
    display_text: `${reg.title_en} (${reg.official_id})`,
    aliases: [reg.official_id],
    source_url: reg.source_url,
    lookup: {
      tool: 'get_article',
      args: { regulation: reg.id, article: '1' },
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
