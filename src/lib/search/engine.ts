import { documentTerms, normalizeWord, tokenize, words } from './normalize';

/*
 * The mock search engine. Pure and client-safe; the data layer feeds it the catalogue.
 *
 * Every query term must match the product (AND), in one of three fields. A term scores the
 * weight of the best field it matches: exact product type > title > attribute (tags, colour
 * names, fabric, occasion, work type). A product's score is the sum over terms; ties go to
 * the better seller (lower salesRank). The last term also matches as a prefix (half weight),
 * so results keep up while someone is still typing ("lehe" -> lehenga).
 *
 * Shopify: `search(query:)` / `predictiveSearch(query:)` do this server-side with the shop's
 * own synonyms and typo tolerance (Search & Discovery app); this file then goes away.
 */

export const FIELD_WEIGHT = { type: 100, title: 10, attribute: 1 } as const;

export type SearchFields = {
  title: string;
  productType: string;
  /** Tags, colour names, fabric, occasion, work type. */
  attributes: string[];
};

type Indexed<T> = {
  item: T;
  rank: number;
  type: Set<string>;
  title: Set<string>;
  attributes: Set<string>;
};

export type SearchHit<T> = { item: T; score: number };

/** Weight of the best match for `term` in `terms` (prefix matches count half). */
function matchWeight(term: string, terms: Set<string>, weight: number, prefix: boolean): number {
  if (terms.has(term)) return weight;
  if (prefix && term.length >= 2) {
    for (const candidate of terms) if (candidate.startsWith(term)) return weight / 2;
  }
  return 0;
}

function score<T>(doc: Indexed<T>, terms: string[]): number {
  let total = 0;
  for (const [index, term] of terms.entries()) {
    const prefix = index === terms.length - 1;
    const best = Math.max(
      matchWeight(term, doc.type, FIELD_WEIGHT.type, prefix),
      matchWeight(term, doc.title, FIELD_WEIGHT.title, prefix),
      matchWeight(term, doc.attributes, FIELD_WEIGHT.attribute, prefix),
    );
    if (best === 0) return 0; // every term must match
    total += best;
  }
  return total;
}

export type SearchIndex<T> = {
  /** Matching items, best first. Empty for a query with no terms. */
  search(query: string): T[];
  /** Matching items with their scores, best first (tests, debugging). */
  hits(query: string): SearchHit<T>[];
};

/** Indexes items once; `search` then tokenises the query and ranks the matches. */
export function createSearchIndex<T>(
  items: readonly T[],
  fieldsOf: (item: T) => SearchFields,
  rankOf: (item: T) => number,
): SearchIndex<T> {
  const docs: Indexed<T>[] = items.map((item) => {
    const fields = fieldsOf(item);
    return {
      item,
      rank: rankOf(item),
      type: new Set(documentTerms(fields.productType)),
      title: new Set(documentTerms(fields.title)),
      attributes: new Set(fields.attributes.flatMap(documentTerms)),
    };
  });

  const hits = (query: string): SearchHit<T>[] => {
    const terms = tokenize(query);
    if (terms.length === 0) return [];
    return docs
      .map((doc) => ({ doc, score: score(doc, terms) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || a.doc.rank - b.doc.rank)
      .map(({ doc, score: s }) => ({ item: doc.item, score: s }));
  };

  return { hits, search: (query) => hits(query).map((hit) => hit.item) };
}

/* ---------------------------------------------------------------- completions */

/** Every term appears in `target`; the last term may be a prefix (still typing). */
function coversTerms(terms: readonly string[], target: readonly string[]): boolean {
  return terms.every((term, index) =>
    index === terms.length - 1 ? target.some((t) => t.startsWith(term)) : target.includes(term),
  );
}

/** Whether a short text (a collection title, a phrase) matches the query. */
export function textMatches(query: string, text: string): boolean {
  const terms = tokenize(query);
  return terms.length > 0 && coversTerms(terms, tokenize(text));
}

export type Phrase = {
  text: string;
  /** How many products the phrase finds; more popular phrases rank higher. */
  count: number;
};

/**
 * Query completions (Shopify predictiveSearch `queries`): phrases that contain every query
 * term (the last one as a prefix), excluding the query itself. Phrases that start with what
 * was typed come first, then the ones that find more products, then the shorter ones.
 */
export function completeQuery(query: string, phrases: readonly Phrase[], limit = 4): string[] {
  const terms = tokenize(query);
  if (terms.length === 0) return [];
  const typed = words(query).join(' ');
  const queryKey = [...terms].sort().join(' ');

  return phrases
    .flatMap((phrase) => {
      const phraseTerms = tokenize(phrase.text);
      if ([...phraseTerms].sort().join(' ') === queryKey) return [];
      if (!coversTerms(terms, phraseTerms)) return [];
      return [{ ...phrase, starts: words(phrase.text).join(' ').startsWith(typed) }];
    })
    .sort(
      (a, b) =>
        Number(b.starts) - Number(a.starts) ||
        b.count - a.count ||
        a.text.length - b.text.length ||
        a.text.localeCompare(b.text),
    )
    .slice(0, limit)
    .map((phrase) => phrase.text);
}

/* ------------------------------------------------------------------ highlight */

export type HighlightSegment = { text: string; match: boolean };

/**
 * Splits `text` into plain and matched segments for bold highlighting. A word matches when
 * it starts with a typed word ("kur" in "kurti sets": "kur" bold), or when it is the same
 * term after normalisation ("lehnga" bolds all of "lehenga").
 */
export function highlightSegments(text: string, query: string): HighlightSegment[] {
  const typed = words(query);
  const terms = new Set(tokenize(query));
  if (typed.length === 0) return [{ text, match: false }];

  const segments: HighlightSegment[] = [];
  const push = (part: string, match: boolean) => {
    if (!part) return;
    const last = segments.at(-1);
    if (last && last.match === match) last.text += part;
    else segments.push({ text: part, match });
  };

  for (const part of text.split(/(\s+)/)) {
    const lower = part.toLowerCase();
    const prefix = typed
      .filter((t) => lower.startsWith(t))
      .reduce((longest, t) => (t.length > longest.length ? t : longest), '');
    if (prefix) {
      push(part.slice(0, prefix.length), true);
      push(part.slice(prefix.length), false);
      continue;
    }
    const [word] = words(part);
    push(part, word !== undefined && terms.has(normalizeWord(word)));
  }
  return segments;
}
