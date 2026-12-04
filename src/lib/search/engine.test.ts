import { describe, expect, it } from 'vitest';

import { completeQuery, createSearchIndex, highlightSegments, textMatches } from './engine';
import { documentTerms, stem, tokenize } from './normalize';
import { closestCategory, colourInQuery, editDistance, noResultLinks } from './suggestions';

type Doc = {
  id: string;
  title: string;
  type: string;
  attributes: string[];
  rank: number;
};

const docs: Doc[] = [
  {
    id: 'kurti-a',
    title: 'Ivory chanderi kurti',
    type: 'Kurti',
    attributes: ['Ivory', 'Chanderi', 'Work'],
    rank: 5,
  },
  {
    id: 'kurti-b',
    title: 'Festive anarkali',
    type: 'Kurti',
    attributes: ['Gold', 'Silk', 'Festive'],
    rank: 2,
  },
  {
    id: 'lehenga-a',
    title: 'Maroon bridal lehenga',
    type: 'Lehenga',
    attributes: ['Maroon', 'Silk', 'Wedding'],
    rank: 9,
  },
  {
    id: 'lehenga-b',
    title: 'Organza lehenga',
    type: 'Lehenga',
    attributes: ['Blush', 'Organza', 'Festive', 'kurti-set'],
    rank: 1,
  },
  {
    id: 'saree-a',
    title: 'Gold tissue saree',
    type: 'Saree',
    attributes: ['Gold', 'Silk', 'Wedding'],
    rank: 3,
  },
  {
    id: 'saree-b',
    title: 'Everyday cotton',
    type: 'Saree',
    attributes: ['Blue', 'Cotton', 'Everyday'],
    rank: 7,
  },
];

const index = createSearchIndex(
  docs,
  (d) => ({ title: d.title, productType: d.type, attributes: d.attributes }),
  (d) => d.rank,
);
const ids = (query: string) => index.search(query).map((d) => d.id);

describe('normalise', () => {
  it('lowercases, strips punctuation and joins hyphenated words', () => {
    expect(tokenize('  Kurti!!  SETS, ')).toEqual(['kurti', 'set']);
    // The apostrophe joins ("kaushals"), then the plural rule applies like anywhere else.
    expect(tokenize("Kaushal's co-ords")).toEqual(['kaushal', 'coord']);
    expect(documentTerms('co-ord V-neck')).toEqual(
      expect.arrayContaining(['coord', 'co', 'ord', 'vneck', 'v', 'neck']),
    );
  });

  it('stems simple plurals', () => {
    expect(stem('kurtis')).toBe('kurti');
    expect(stem('sarees')).toBe('saree');
    expect(stem('lehengas')).toBe('lehenga');
    expect(stem('dresses')).toBe('dress');
    expect(stem('accessories')).toBe('accessory');
    // Not plurals.
    expect(stem('dress')).toBe('dress');
    expect(stem('silk')).toBe('silk');
    expect(stem('gas')).toBe('gas');
  });

  it('maps synonyms, also after stemming', () => {
    expect(tokenize('lehnga')).toEqual(['lehenga']);
    expect(tokenize('lehanga')).toEqual(['lehenga']);
    expect(tokenize('lehngas')).toEqual(['lehenga']);
    expect(tokenize('sari saris')).toEqual(['saree']);
    expect(tokenize('kurta kurtas')).toEqual(['kurti']);
    expect(tokenize('golden')).toEqual(['gold']);
    expect(tokenize('bridal')).toEqual(['wedding']);
  });

  it('drops stopwords from queries', () => {
    expect(tokenize('lehenga for the wedding')).toEqual(['lehenga', 'wedding']);
    expect(tokenize('   ')).toEqual([]);
  });
});

describe('search', () => {
  it('matches type, title and attributes; every term must match', () => {
    expect(ids('silk')).toEqual(['kurti-b', 'saree-a', 'lehenga-a']);
    expect(ids('gold saree')).toEqual(['saree-a']);
    expect(ids('velvet kurti blue')).toEqual([]);
    expect(ids('zzzz')).toEqual([]);
    expect(ids('')).toEqual([]);
  });

  it('applies synonyms', () => {
    expect(ids('lehnga')).toEqual(ids('lehenga'));
    expect(ids('lehanga')).toEqual(['lehenga-b', 'lehenga-a']);
    expect(ids('sari')).toEqual(ids('saree'));
    expect(ids('kurta')).toEqual(ids('kurti'));
    expect(ids('golden')).toEqual(ids('gold'));
    // bridal -> wedding finds the wedding pieces, not only the one titled "bridal".
    expect(ids('bridal')).toEqual(expect.arrayContaining(['lehenga-a', 'saree-a']));
  });

  it('applies plural stemming', () => {
    expect(ids('kurtis')).toEqual(ids('kurti'));
    expect(ids('sarees')).toEqual(['saree-a', 'saree-b']);
    expect(ids('lehengas')).toEqual(ids('lehenga'));
  });

  it('ranks exact type > title > attribute, ties by salesRank', () => {
    // "kurti": both kurtis by type (rank 2 before 5); lehenga-b only by its kurti-set tag.
    expect(ids('kurti')).toEqual(['kurti-b', 'kurti-a', 'lehenga-b']);
    const [typeHit, , tagHit] = index.hits('kurti');
    expect(typeHit!.score).toBeGreaterThan(tagHit!.score);

    // "gold": the saree titled gold beats the kurti that only comes in gold.
    expect(ids('gold')).toEqual(['saree-a', 'kurti-b']);

    // "festive": title match (kurti-b) beats attribute-only (lehenga-b, rank 1).
    expect(ids('festive')).toEqual(['kurti-b', 'lehenga-b']);

    // Equal scores: best seller first.
    expect(ids('saree')).toEqual(['saree-a', 'saree-b']);
  });

  it('matches the last term as a prefix while typing, scored below a full word', () => {
    expect(ids('lehe')).toEqual(['lehenga-b', 'lehenga-a']);
    expect(ids('silk kur')).toEqual(['kurti-b']);
    // Only the last term may be partial.
    expect(ids('kur silk')).toEqual([]);
    const [full] = index.hits('lehenga');
    const [partial] = index.hits('lehe');
    expect(partial!.score).toBeLessThan(full!.score);
  });
});

describe('completions', () => {
  const phrases = [
    { text: 'kurti sets', count: 3 },
    { text: 'cotton kurti', count: 9 },
    { text: 'kurti', count: 18 },
    { text: 'festive kurti', count: 6 },
    { text: 'chanderi kurti', count: 4 },
    { text: 'bridal lehenga', count: 5 },
    { text: 'silk saree', count: 8 },
  ];

  it('completes the query, starts-with first, then by popularity; max 4', () => {
    expect(completeQuery('kurti', phrases)).toEqual([
      'kurti sets',
      'cotton kurti',
      'festive kurti',
      'chanderi kurti',
    ]);
    expect(completeQuery('kur', phrases, 2)).toEqual(['kurti', 'kurti sets']);
  });

  it('uses synonyms and leaves out the query itself', () => {
    expect(completeQuery('lehnga', phrases)).toEqual(['bridal lehenga']);
    expect(completeQuery('sari', phrases)).toEqual(['silk saree']);
    expect(completeQuery('zzzz', phrases)).toEqual([]);
  });

  it('textMatches checks short texts like collection titles', () => {
    expect(textMatches('kurti', 'Kurti Sets')).toBe(true);
    expect(textMatches('lehnga', 'Lehenga')).toBe(true);
    expect(textMatches('new', 'New Arrivals')).toBe(true);
    expect(textMatches('saree', 'Kurti')).toBe(false);
  });
});

describe('highlight', () => {
  const bold = (text: string, query: string) =>
    highlightSegments(text, query)
      .map((s) => (s.match ? `[${s.text}]` : s.text))
      .join('');

  it('bolds the typed part of each word', () => {
    expect(bold('kurti sets', 'kurti')).toBe('[kurti] sets');
    expect(bold('cotton kurti', 'kur')).toBe('cotton [kur]ti');
    expect(bold('Festive Kurti Sets', 'festive kurti')).toBe('[Festive] [Kurti] Sets');
  });

  it('bolds whole words matched through synonyms or plurals', () => {
    expect(bold('bridal lehenga', 'lehnga')).toBe('bridal [lehenga]');
    expect(bold('silk saree', 'sari')).toBe('silk [saree]');
  });

  it('leaves text alone without a match', () => {
    expect(bold('silk saree', '')).toBe('silk saree');
    expect(bold('silk saree', 'zzzz')).toBe('silk saree');
  });
});

describe('no-result links', () => {
  it('picks the closest category and a colour from the query', () => {
    expect(editDistance('kurt', 'kurti')).toBe(1);
    expect(closestCategory('velvet kurti blue')).toBe('Kurti');
    expect(closestCategory('sarree')).toBe('Saree');
    expect(colourInQuery('velvet kurti blue')).toBe('Blue');
    expect(colourInQuery('zzzz')).toBeNull();

    expect(noResultLinks('velvet kurti blue')).toEqual([
      { label: 'Kurti', href: '/shop/kurti' },
      { label: 'Blue', href: '/shop?colour=blue' },
      { label: 'New In', href: '/shop/new-arrivals' },
    ]);
    // No colour in the query: Bestsellers instead.
    expect(noResultLinks('lehangaa zz').map((l) => l.label)).toEqual([
      'Lehenga',
      'Bestsellers',
      'New In',
    ]);
  });
});
