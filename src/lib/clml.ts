import { XMLParser } from 'fast-xml-parser';

export interface ClmlArticle {
  article_number: string;
  title_en: string | null;
  body_en: string;
  parent_path: string | null;
}

export interface ClmlDefinition {
  term: string;
  definition_en: string;
}

export interface ParsedClml {
  articles: ClmlArticle[];
  definitions: ClmlDefinition[];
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
    .filter(([k]) => !k.startsWith('@_'))
    .map(([, v]) => collectText(v))
    .join(' ')
    .trim();
}

function normaliseArray<T>(x: T | T[] | undefined): T[] {
  if (x == null) return [];
  return Array.isArray(x) ? x : [x];
}

function extractDefinitions(body: string): ClmlDefinition[] {
  const out: ClmlDefinition[] = [];
  const re = /"([^"]+)"\s*means\s+([^"]+?)(?=(?:"|$))/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    const term = (m[1] ?? '').trim();
    const def = (m[2] ?? '').trim().replace(/[.;]$/, '');
    if (term && def && def.length > 5) out.push({ term, definition_en: def });
  }
  return out;
}

/**
 * Walks CLML Part/P1group/P1 structures and extracts regulation-numbered articles.
 * UK SIs call articles "regulations" and number them sequentially (1, 2, 3...).
 */
function walkClml(
  node: unknown,
  parentPath: string[],
  articles: ClmlArticle[],
  definitions: ClmlDefinition[],
  schedulePrefix: string,
): void {
  if (node == null || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) walkClml(item, parentPath, articles, definitions, schedulePrefix);
    return;
  }
  const obj = node as Record<string, unknown>;

  // Process P1group (contains a Title + P1 elements)
  if ('P1group' in obj) {
    for (const group of normaliseArray(obj.P1group as unknown)) {
      const g = group as Record<string, unknown>;
      const groupTitle = g.Title ? String(g.Title) : null;

      for (const p1 of normaliseArray(g.P1 as unknown)) {
        const p = p1 as Record<string, unknown>;
        const rawNum = String(p.Pnumber ?? '');
        // Prefix schedule articles to avoid UNIQUE clashes with main body articles
        const num = schedulePrefix ? `${schedulePrefix}.${rawNum}` : rawNum;
        const bodyText = collectText(p.P1para ?? p);

        articles.push({
          article_number: num,
          title_en: groupTitle,
          body_en: bodyText,
          parent_path: parentPath.length > 0 ? parentPath.join(' — ') : null,
        });

        if (groupTitle && /interpretation|definition/i.test(groupTitle)) {
          definitions.push(...extractDefinitions(bodyText));
        }
      }
    }
  }

  // Descend into structural containers (Part, Schedules, Schedule, ScheduleBody)
  for (const containerKey of ['Part', 'Schedules', 'Schedule', 'ScheduleBody']) {
    if (containerKey in obj) {
      for (const container of normaliseArray(obj[containerKey] as unknown)) {
        const c = container as Record<string, unknown>;
        const num = c.Number ? String(c.Number) : '';
        const title = c.Title ? String(c.Title) : '';
        const label = [num, title].filter(Boolean).join(' — ');
        const childPath = label ? [...parentPath, label] : parentPath;

        // Derive schedule prefix (e.g., "Sch1") when entering a Schedule
        let childSchedulePrefix = schedulePrefix;
        if (containerKey === 'Schedule' && num) {
          const schNum = num.replace(/^Schedule\s*/i, '');
          childSchedulePrefix = `Sch${schNum}`;
        }

        walkClml(container, childPath, articles, definitions, childSchedulePrefix);
      }
    }
  }
}

export function parseClml(xml: string): ParsedClml {
  const doc = xmlParser.parse(xml) as Record<string, unknown>;
  const legislation = doc.Legislation as Record<string, unknown>;
  if (!legislation) throw new Error('Missing <Legislation> root');
  const body = legislation.Body as Record<string, unknown>;
  if (!body) throw new Error('Missing <Body>');

  const articles: ClmlArticle[] = [];
  const definitions: ClmlDefinition[] = [];
  walkClml(body, [], articles, definitions, '');

  return { articles, definitions };
}
