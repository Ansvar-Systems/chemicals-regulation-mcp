import type { Citation } from '../meta-envelope.js';
import type { Regulation, Article, JurisdictionId } from '../types.js';

function articlePrefix(jurisdictionId: JurisdictionId): string {
  switch (jurisdictionId) {
    case 'US': return '§ ';
    case 'INTL': return '';
    default: return 'Article ';
  }
}

export function citeRegulation(reg: Regulation): Citation {
  return {
    canonical_ref: reg.id,
    display_text: `${reg.title_en} (${reg.official_id})`,
    aliases: [reg.official_id],
    source_url: reg.source_url,
    lookup: {
      tool: 'list_regulations',
      args: { jurisdiction: reg.jurisdiction_id },
    },
  };
}

export function citeArticle(reg: Regulation, article: Article): Citation {
  const prefix = articlePrefix(reg.jurisdiction_id);
  return {
    canonical_ref: `${reg.id} ${prefix}${article.article_number}`,
    display_text: `${reg.id} ${prefix}${article.article_number}${article.title_en ? ` — ${article.title_en}` : ''}`,
    source_url: reg.source_url,
    lookup: {
      tool: 'get_article',
      args: { regulation: reg.id, article: article.article_number },
    },
  };
}
