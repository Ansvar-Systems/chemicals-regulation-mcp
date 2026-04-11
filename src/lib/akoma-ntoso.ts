import { XMLParser } from 'fast-xml-parser';

export interface ParsedArticle {
  article_number: string;
  title_en: string | null;
  body_en: string;
  parent_path: string | null;
}

export interface ParsedRecital {
  recital_number: number;
  body_en: string;
}

export interface ParsedDefinition {
  term: string;
  definition_en: string;
}

export interface ParsedRegulation {
  articles: ParsedArticle[];
  recitals: ParsedRecital[];
  definitions: ParsedDefinition[];
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  preserveOrder: false,
  textNodeName: '#text',
  trimValues: true,
});

function collectText(node: unknown): string {
  if (node == null) return '';
  if (typeof node === 'string') return node;
  if (typeof node !== 'object') return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(' ').trim();
  const obj = node as Record<string, unknown>;
  if ('#text' in obj && typeof obj['#text'] === 'string') return obj['#text'];
  return Object.entries(obj)
    .filter(([k]) => !k.startsWith('@_') && k !== 'num')
    .map(([, v]) => collectText(v))
    .join(' ')
    .trim();
}

function normaliseArray<T>(x: T | T[] | undefined): T[] {
  if (x == null) return [];
  return Array.isArray(x) ? x : [x];
}

function extractArticleNumber(num: string): string {
  return num.replace(/^Article\s+/i, '').trim();
}

function extractRecitalNumber(num: string): number {
  const m = num.match(/\((\d+)\)/);
  if (!m) throw new Error(`Cannot parse recital number from '${num}'`);
  return Number(m[1]);
}

function parseDefinitionsFromArticle(body: string): ParsedDefinition[] {
  // Definitions articles typically list terms as '"term": definition.' or '"term" means ...'.
  const out: ParsedDefinition[] = [];
  const re = /"([^"]+)"\s*[:=]?\s*(?:means\s*)?([^"]+?)(?=(?:"|$))/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    const term = (m[1] ?? '').trim();
    const def = (m[2] ?? '').trim().replace(/[.;]$/, '');
    if (term && def && def.length > 5) out.push({ term, definition_en: def });
  }
  return out;
}

export function parseAkomaNtoso(xml: string): ParsedRegulation {
  const doc = xmlParser.parse(xml) as Record<string, unknown>;
  const akn = doc.akomaNtoso as Record<string, unknown>;
  if (!akn) throw new Error('Missing <akomaNtoso> root');
  const act = akn.act as Record<string, unknown>;
  if (!act) throw new Error('Missing <act>');

  const recitals: ParsedRecital[] = [];
  const preamble = act.preamble as Record<string, unknown> | undefined;
  if (preamble) {
    for (const r of normaliseArray(preamble.recital as unknown)) {
      const rec = r as Record<string, unknown>;
      const num = String(rec.num ?? '');
      const body = collectText(rec);
      recitals.push({ recital_number: extractRecitalNumber(num), body_en: body });
    }
  }

  const articles: ParsedArticle[] = [];
  const definitions: ParsedDefinition[] = [];
  const body = act.body as Record<string, unknown> | undefined;
  if (body) {
    const chapters = normaliseArray(body.chapter as unknown);
    for (const c of chapters) {
      const chapter = c as Record<string, unknown>;
      const chapterNum = String(chapter.num ?? '');
      const chapterHeading = String(chapter.heading ?? '');
      const parentPath = [chapterNum, chapterHeading].filter(Boolean).join(' — ');
      for (const a of normaliseArray(chapter.article as unknown)) {
        const art = a as Record<string, unknown>;
        const num = extractArticleNumber(String(art.num ?? ''));
        const title = art.heading ? String(art.heading) : null;
        const bodyText = collectText(art);
        articles.push({
          article_number: num,
          title_en: title,
          body_en: bodyText,
          parent_path: parentPath || null,
        });
        if (title && /definition/i.test(title)) {
          definitions.push(...parseDefinitionsFromArticle(bodyText));
        }
      }
    }
  }

  return { articles, recitals, definitions };
}
