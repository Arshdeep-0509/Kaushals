import type { Metadata } from 'next';
import { describe, expect, it, vi } from 'vitest';

/*
 * Every route's generateMetadata, called with mock params the way Next would: unique title,
 * description, canonical, Open Graph + Twitter card, and robots where the page must stay out
 * of search results. Runs against the mock data provider.
 */

vi.mock('server-only', () => ({}));
vi.mock('next/font/google', () => ({
  Playfair_Display: () => ({ variable: 'font-playfair' }),
  Jost: () => ({ variable: 'font-jost' }),
}));
vi.mock('next/cache', () => ({
  cacheLife: () => {},
  cacheTag: () => {},
  refresh: () => {},
  revalidateTag: () => {},
  updateTag: () => {},
}));

const params = <T extends object>(value: T) => ({ params: Promise.resolve(value) });
const searchParams = (value: Record<string, string> = {}) => ({
  searchParams: Promise.resolve(value),
});

type Generate = (props: never) => Metadata | Promise<Metadata>;

/** Route, module loader, props for generateMetadata, and what the result must say. */
type Case = {
  route: string;
  load: () => Promise<{ generateMetadata: Generate }>;
  props?: object;
  canonical: string;
  noindex: boolean;
  title?: string | RegExp;
};

const CASES: Case[] = [
  {
    route: '/',
    load: () => import('./(site)/(home)/page'),
    canonical: '/',
    noindex: false,
    title: /^Kaushal's/,
  },
  {
    route: '/shop',
    load: () => import('./(site)/shop/page'),
    props: searchParams(),
    canonical: '/shop',
    noindex: false,
  },
  {
    route: '/shop/kurti',
    load: () => import('./(site)/shop/[collection]/page'),
    props: { ...params({ collection: 'kurti' }), ...searchParams() },
    canonical: '/shop/kurti',
    noindex: false,
    title: /^Kurti/,
  },
  {
    route: '/shop/kurti?colour=ivory (one filter group: still indexable)',
    load: () => import('./(site)/shop/[collection]/page'),
    props: { ...params({ collection: 'kurti' }), ...searchParams({ colour: 'ivory' }) },
    canonical: '/shop/kurti',
    noindex: false,
  },
  {
    route: '/shop/kurti?colour=…&fabric=… (two groups: noindex)',
    load: () => import('./(site)/shop/[collection]/page'),
    props: {
      ...params({ collection: 'kurti' }),
      ...searchParams({ colour: 'ivory', fabric: 'cotton' }),
    },
    canonical: '/shop/kurti',
    noindex: true,
  },
  {
    route: '/products/[handle]',
    load: () => import('./(site)/products/[handle]/page'),
    props: params({ handle: 'kurti-ivory-chanderi-01' }),
    canonical: '/products/kurti-ivory-chanderi-01',
    noindex: false,
  },
  {
    route: '/search?q=silk',
    load: () => import('./(site)/search/page'),
    props: searchParams({ q: 'silk' }),
    canonical: '/search',
    noindex: true,
    title: 'Search: silk',
  },
  {
    route: '/pages/about',
    load: () => import('./(site)/pages/[handle]/page'),
    props: params({ handle: 'about' }),
    canonical: '/pages/about',
    noindex: false,
  },
  {
    route: '/pages/faq',
    load: () => import('./(site)/pages/[handle]/page'),
    props: params({ handle: 'faq' }),
    canonical: '/pages/faq',
    noindex: false,
  },
  {
    route: '/pages/contact',
    load: () => import('./(site)/pages/contact/page'),
    canonical: '/pages/contact',
    noindex: false,
    title: 'Contact us',
  },
  {
    route: '/cart',
    load: () => import('./(site)/cart/page'),
    canonical: '/cart',
    noindex: true,
  },
  {
    route: '/wishlist',
    load: () => import('./(site)/wishlist/page'),
    canonical: '/wishlist',
    noindex: true,
  },
  {
    route: '/account/login',
    load: () => import('./(site)/account/login/page'),
    canonical: '/account/login',
    noindex: true,
    title: 'Sign in',
  },
  {
    route: '/account',
    load: () => import('./(site)/account/(protected)/(sections)/page'),
    canonical: '/account',
    noindex: true,
  },
  {
    route: '/account/orders',
    load: () => import('./(site)/account/(protected)/(sections)/orders/page'),
    canonical: '/account/orders',
    noindex: true,
  },
  {
    route: '/account/addresses',
    load: () => import('./(site)/account/(protected)/(sections)/addresses/page'),
    canonical: '/account/addresses',
    noindex: true,
  },
  {
    route: '/account/profile',
    load: () => import('./(site)/account/(protected)/(sections)/profile/page'),
    canonical: '/account/profile',
    noindex: true,
  },
  {
    route: '/account/orders/[id]',
    load: () => import('./(site)/account/(protected)/orders/[id]/page'),
    props: params({ id: '1042' }),
    canonical: '/account/orders/1042',
    noindex: true,
  },
  {
    route: '/account/orders/[id]/invoice',
    load: () => import('./(print)/account/orders/[id]/invoice/page'),
    props: params({ id: '1042' }),
    canonical: '/account/orders/1042/invoice',
    noindex: true,
  },
  {
    route: '/checkout',
    load: () => import('./(checkout)/checkout/page'),
    canonical: '/checkout',
    noindex: true,
  },
  {
    route: '/checkout/thank-you',
    load: () => import('./(checkout)/checkout/thank-you/page'),
    canonical: '/checkout/thank-you',
    noindex: true,
  },
  {
    route: '/styleguide',
    load: () => import('./(site)/styleguide/page'),
    canonical: '/styleguide',
    noindex: true,
  },
  {
    route: '/styleguide/states',
    load: () => import('./(site)/styleguide/states/page'),
    canonical: '/styleguide/states',
    noindex: true,
  },
];

const titleOf = (metadata: Metadata) => {
  const { title } = metadata;
  if (typeof title === 'string') return title;
  if (title && 'absolute' in title) return title.absolute;
  return undefined;
};

// The first import of a route module pulls in its component tree.
describe('route metadata', { timeout: 30_000 }, () => {
  const seen = new Map<string, string>();

  it.each(CASES)('$route', async ({ load, props, canonical, noindex, title }) => {
    const { generateMetadata } = await load();
    const metadata = await generateMetadata((props ?? {}) as never);
    const pageTitle = titleOf(metadata);

    expect(pageTitle).toBeTruthy();
    if (title) expect(pageTitle).toMatch(title);
    expect(metadata.description).toBeTruthy();
    expect(metadata.alternates?.canonical).toBe(canonical);
    expect(metadata.openGraph?.title).toContain(pageTitle);
    expect(metadata.openGraph?.images).toBeTruthy();
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image' });

    if (noindex) expect(metadata.robots).toMatchObject({ index: false });
    else expect(metadata.robots).toBeUndefined();

    // Unique titles across routes (filtered variants of one listing share theirs).
    const owner = seen.get(pageTitle!);
    if (owner && owner !== canonical) throw new Error(`"${pageTitle}" is also used by ${owner}`);
    seen.set(pageTitle!, canonical);
  });

  it('brands every non-home title through the root template', async () => {
    const { metadata } = await import('./layout');
    expect(metadata.title).toMatchObject({ template: "%s · Kaushal's" });
  });
});
