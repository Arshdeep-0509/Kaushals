import { describe, expect, it } from 'vitest';

import { filterGroupCount, noindexListing } from './robots';

const q = (query: string) => new URLSearchParams(query);

describe('listing robots', () => {
  it('counts filter groups, not values, sort, page or sub-chips', () => {
    expect(filterGroupCount(q(''))).toBe(0);
    expect(filterGroupCount(q('sort=price-asc&page=2&sub=kurti-sets'))).toBe(0);
    expect(filterGroupCount(q('colour=ivory,gold'))).toBe(1);
    expect(filterGroupCount(q('colour=ivory&size=m'))).toBe(2);
    expect(filterGroupCount(q('price=2000-4000&instock=1&fabric=cotton'))).toBe(3);
    expect(filterGroupCount(q('colour=&size=m'))).toBe(1);
  });

  it('noindexes two or more groups', () => {
    expect(noindexListing(q('colour=ivory&sort=price-asc'))).toBe(false);
    expect(noindexListing(q('colour=ivory&size=m'))).toBe(true);
  });
});
