/*
 * Query and document normalisation for the search engine. Pure and client-safe: the overlay
 * uses it to highlight suggestions, the data layer to match products.
 *
 *   "Lehngas, Golden!"  ->  ["lehenga", "gold"]
 *
 * Steps per word: lowercase, strip punctuation (hyphens and apostrophes join: "co-ord" ->
 * "coord", "Kaushal's" -> "kaushals"), synonyms, plural stemming, synonyms again (so
 * "saris" -> "sari" -> "saree").
 */

/** Spelling variants and near-synonyms, mapped to the word the catalogue uses. */
export const SYNONYMS: Readonly<Record<string, string>> = {
  lehnga: 'lehenga',
  lehanga: 'lehenga',
  lengha: 'lehenga',
  lahenga: 'lehenga',
  sari: 'saree',
  sary: 'saree',
  kurta: 'kurti',
  kurtha: 'kurti',
  kurty: 'kurti',
  golden: 'gold',
  bridal: 'wedding',
  bride: 'wedding',
  pink: 'blush',
  cream: 'ivory',
  offwhite: 'ivory',
};

/** Filler words that never narrow a search ("lehenga for wedding"). */
const STOPWORDS = new Set(['a', 'an', 'and', 'for', 'in', 'of', 'on', 'the', 'to', 'with']);

/** Words that never end in a plural "s" (stemming would break them). */
const NOT_PLURAL = /(ss|us|ous)$/;

/**
 * Simple English plural stemming, enough for a fashion catalogue:
 * kurtis -> kurti, sarees -> saree, dresses -> dress, accessories -> accessory.
 */
export function stem(word: string): string {
  if (word.length <= 3 || /\d/.test(word) || NOT_PLURAL.test(word)) return word;
  if (/(ss|sh|ch|x|z)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith('s')) return word.slice(0, -1);
  return word;
}

/** One word (already lowercase, no punctuation) to its canonical search term. */
export function normalizeWord(word: string): string {
  const direct = SYNONYMS[word] ?? word;
  const stemmed = stem(direct);
  return SYNONYMS[stemmed] ?? stemmed;
}

/** Splits text into lowercase words: joiners (- ' ’) vanish, other punctuation separates. */
export function words(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-'’]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** Normalised query terms, stopwords and duplicates removed, in typed order. */
export function tokenize(text: string): string[] {
  return [
    ...new Set(
      words(text)
        .filter((w) => !STOPWORDS.has(w))
        .map(normalizeWord),
    ),
  ];
}

/**
 * Document terms. Joined words also index their parts ("co-ord" -> coord, co, ord; "V-neck"
 * -> vneck, v, neck) so "v neck" and "vneck" both match.
 */
export function documentTerms(text: string): string[] {
  const terms = new Set<string>();
  for (const part of text.toLowerCase().split(/\s+/)) {
    for (const word of words(part)) terms.add(normalizeWord(word));
    if (/[-'’]/.test(part)) {
      for (const piece of part.split(/[-'’]/)) {
        for (const word of words(piece)) terms.add(normalizeWord(word));
      }
    }
  }
  return [...terms];
}
