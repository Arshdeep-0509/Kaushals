import { describe, expect, it } from 'vitest';

import { formatINR } from '@/lib/utils';

import {
  DEFAULT_LISTING_STATE,
  activeFilterChips,
  clearAll,
  clearGroup,
  createListingState,
  parseListingParams,
  serializeListingState,
  setPage,
  setRange,
  setSort,
  toggleValue,
} from './url-state';

const parse = (query: string) => parseListingParams(new URLSearchParams(query));
const roundTrip = (query: string) => serializeListingState(parse(query));

describe('parseListingParams / serializeListingState', () => {
  it('re-serialises the acceptance URL identically', () => {
    expect(roundTrip('colour=ivory&size=m&sort=price-asc')).toBe(
      'colour=ivory&size=m&sort=price-asc',
    );
  });

  it('round-trips every param', () => {
    const query =
      'category=kurti,saree&colour=gold,ivory&discount=30&fabric=cotton&fit=a-line&instock=1&neck=v-neck' +
      '&occasion=festive&page=2&price=2000-4000&size=free-size,m&sleeve=3-4-sleeve&sort=new&sub=kurti-sets&work=mirror-work';
    expect(roundTrip(query)).toBe(query);
    expect(serializeListingState(parse(roundTrip(query)))).toBe(query);
  });

  it('produces a stable, sorted query regardless of input order', () => {
    expect(roundTrip('sort=price-asc&size=m&colour=ivory,gold&colour=blush')).toBe(
      'colour=blush,gold,ivory&size=m&sort=price-asc',
    );
    expect(roundTrip('colour=gold,gold,IVORY')).toBe('colour=gold,ivory');
  });

  it('omits defaults', () => {
    expect(serializeListingState(DEFAULT_LISTING_STATE)).toBe('');
    expect(roundTrip('sort=recommended&page=1&instock=0')).toBe('');
  });

  it('accepts a Next.js searchParams object, including repeated keys', () => {
    const state = parseListingParams({
      colour: ['ivory', 'gold'],
      size: 'm',
      q: 'silk',
      page: undefined,
    });
    expect(state.filters.colour).toEqual(['gold', 'ivory']);
    expect(state.filters.size).toEqual(['m']);
  });

  it('parses open-ended price ranges', () => {
    expect(parse('price=-2000').price).toEqual({ min: null, max: 2000 });
    expect(parse('price=15000-').price).toEqual({ min: 15000, max: null });
    expect(parse('price=0-2000').price).toEqual({ min: null, max: 2000 });
  });
});

describe('invalid params', () => {
  it('ignores unknown values and keys', () => {
    const state = parse('colour=ivory,neon&size=xxxl&fabric=<script>&foo=bar&workType=zari');
    expect(state.filters.colour).toEqual(['ivory']);
    expect(state.filters.size).toEqual([]);
    expect(state.filters.fabric).toEqual([]);
    expect(state.filters.workType).toEqual([]); // the URL key is "work"
    expect(serializeListingState(state)).toBe('colour=ivory');
  });

  it('falls back to defaults for malformed scalars', () => {
    const state = parse(
      'sort=cheapest&page=0&discount=25&price=4000-2000&instock=yes&sub=Kurti Sets',
    );
    expect(state).toEqual(DEFAULT_LISTING_STATE);
  });

  it('rejects junk pages and prices', () => {
    for (const page of ['-1', 'abc', '1.5', '9999', '01'])
      expect(parse(`page=${page}`).page).toBe(1);
    for (const price of ['-', 'abc', '1-2-3', '100000000-', ' '])
      expect(parse(`price=${price}`).price).toBeNull();
    expect(parse('page=3').page).toBe(3);
  });

  it('never throws', () => {
    expect(() => parse('%E0%A4%A=1&colour=%ZZ&price=%')).not.toThrow();
  });
});

describe('state helpers', () => {
  const base = createListingState({ page: 3, sort: 'price-desc' });

  it('toggleValue adds and removes multi values and resets the page', () => {
    const added = toggleValue(base, 'colour', 'ivory');
    expect(added.filters.colour).toEqual(['ivory']);
    expect(added.page).toBe(1);
    expect(toggleValue(added, 'colour', 'ivory').filters.colour).toEqual([]);
  });

  it('toggleValue treats discount and price presets as radios', () => {
    const d30 = toggleValue(base, 'discount', '30');
    expect(d30.discount).toBe(30);
    expect(toggleValue(d30, 'discount', '40').discount).toBe(40);
    expect(toggleValue(d30, 'discount', '30').discount).toBeNull();
    expect(toggleValue(base, 'discount', '33')).toBe(base);

    const p = toggleValue(base, 'price', '2000-4000');
    expect(p.price).toEqual({ min: 2000, max: 4000 });
    expect(toggleValue(p, 'price', '2000-4000').price).toBeNull();
  });

  it('toggleValue flips availability', () => {
    expect(toggleValue(base, 'availability', '1').inStock).toBe(true);
  });

  it('setRange validates and clears', () => {
    expect(setRange(base, { min: 3000, max: 9000 }).price).toEqual({ min: 3000, max: 9000 });
    expect(setRange(base, { min: 9000, max: 3000 }).price).toBeNull();
    expect(setRange(base, null).price).toBeNull();
  });

  it('setSort resets the page; setPage clamps', () => {
    expect(setSort(base, 'new')).toMatchObject({ sort: 'new', page: 1 });
    expect(setPage(base, 0).page).toBe(1);
    expect(setPage(base, 5000).page).toBe(100);
  });

  it('clearGroup and clearAll', () => {
    const busy = parse(
      'colour=ivory&size=m&discount=30&instock=1&price=-2000&sort=new&sub=co-ords&page=2',
    );
    expect(clearGroup(busy, 'colour').filters.colour).toEqual([]);
    expect(clearGroup(busy, 'colour').filters.size).toEqual(['m']);
    expect(clearGroup(busy, 'discount').discount).toBeNull();
    expect(clearGroup(busy, 'price').price).toBeNull();
    expect(clearGroup(busy, 'availability').inStock).toBe(false);
    expect(serializeListingState(clearAll(busy))).toBe('sort=new&sub=co-ords');
  });

  it('activeFilterChips labels every selection in group order', () => {
    const state = parse('size=m&colour=ivory&discount=30&instock=1&price=-2000');
    const groups = (['price', 'colour', 'size', 'discount', 'availability'] as const).map((id) => ({
      id,
      label: id,
      type: 'checkbox' as const,
      param: id,
      options: [],
      moreOptions: [],
      selectedCount: 0,
    }));
    expect(activeFilterChips(state, groups)).toEqual([
      { group: 'price', value: '-2000', label: `Under ${formatINR(2000)}` },
      { group: 'colour', value: 'ivory', label: 'Ivory' },
      { group: 'size', value: 'm', label: 'M' },
      { group: 'discount', value: '30', label: '30% and above' },
      { group: 'availability', value: '1', label: 'In stock only' },
    ]);
    // Groups that are not offered produce no chips.
    expect(activeFilterChips(state, groups.slice(1, 2))).toHaveLength(1);
  });
});
