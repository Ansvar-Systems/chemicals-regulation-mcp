export interface Citation {
  canonical_ref: string;
  display_text: string;
  aliases?: string[];
  source_url?: string;
  lookup: {
    tool: string;
    args: Record<string, string>;
  };
}

export interface ResponseMeta {
  disclaimer: string;
  data_age: string;
  source_version?: string;
}

const DISCLAIMER =
  'This response is informational. It is not professional advice; always verify against the authoritative source (sources.yml / COVERAGE.md).';

export function responseMeta(opts?: { source_version?: string; retrieved_at?: string }): {
  _meta: ResponseMeta;
} {
  return {
    _meta: {
      disclaimer: DISCLAIMER,
      data_age: (opts?.retrieved_at ?? new Date().toISOString()).slice(0, 10),
      ...(opts?.source_version ? { source_version: opts.source_version } : {}),
    },
  };
}

export function withCitation<T extends object>(payload: T, citation: Citation): T & { _citation: Citation } {
  return { ...payload, _citation: citation };
}

export function withCitationPerItem<T extends object>(
  items: T[],
  build: (item: T) => Citation,
): Array<T & { _citation: Citation }> {
  return items.map((item) => ({ ...item, _citation: build(item) }));
}

/** Escape SQL LIKE wildcards (% and _) in user input before wrapping with %...%. */
export function escapeLike(s: string): string {
  return s.replace(/[%_]/g, '\\$&');
}
