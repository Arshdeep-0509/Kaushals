export { breakpoints, designWidths } from '@/lib/design-tokens';

/* ------------------------------------------------------------------ Routes */

export const ROUTES = {
  home: '/',
  shop: '/shop',
  collection: (handle: string) => `/shop/${handle}`,
  product: (handle: string) => `/products/${handle}`,
  search: '/search',
  searchFor: (query: string) => `/search?q=${encodeURIComponent(query)}`,
  cart: '/cart',
  wishlist: '/wishlist',
  checkout: '/checkout',
  thankYou: '/checkout/thank-you',
  account: '/account',
  login: '/account/login',
  orders: '/account/orders',
  addresses: '/account/addresses',
  profile: '/account/profile',
  order: (id: string) => `/account/orders/${id}`,
  invoice: (id: string) => `/account/orders/${id}/invoice`,
  contact: '/pages/contact',
  page: (handle: InfoPageHandle) => `/pages/${handle}`,
  styleguide: '/styleguide',
} as const;

/** Content pages served by /pages/[handle]. Contact has its own route. */
export const INFO_PAGES = [
  { handle: 'about', title: 'Our story' },
  { handle: 'craft', title: 'The craft' },
  { handle: 'careers', title: 'Careers' },
  { handle: 'shipping', title: 'Shipping' },
  { handle: 'returns', title: 'Returns & exchanges' },
  { handle: 'size-guide', title: 'Size guide' },
  { handle: 'faq', title: 'FAQ' },
  { handle: 'privacy', title: 'Privacy policy' },
  { handle: 'terms', title: 'Terms of service' },
] as const;

export type InfoPageHandle = (typeof INFO_PAGES)[number]['handle'];

/* -------------------------------------------------------------- Navigation */

export type NavLink = { label: string; href: string };

export type MainNavItem = NavLink & {
  /** Opens the mega menu on desktop instead of navigating. */
  megaMenu?: boolean;
};

export const MAIN_NAV: MainNavItem[] = [
  { label: 'Shop', href: ROUTES.shop, megaMenu: true },
  { label: 'New In', href: ROUTES.collection('new-arrivals') },
  { label: 'About', href: ROUTES.page('about') },
];

export type MegaMenuColumn = { title: string; links: NavLink[] };

export type MegaMenuTile = NavLink & { imageLabel: string };

export const MEGA_MENU: { columns: MegaMenuColumn[]; tiles: MegaMenuTile[] } = {
  columns: [
    {
      title: 'Categories',
      links: [
        { label: 'All Products', href: ROUTES.shop },
        { label: 'Kurti', href: ROUTES.collection('kurti') },
        { label: 'Lehenga', href: ROUTES.collection('lehenga') },
        { label: 'Saree', href: ROUTES.collection('saree') },
      ],
    },
    {
      title: 'Featured',
      links: [
        { label: 'New Arrivals', href: ROUTES.collection('new-arrivals') },
        { label: 'Bestsellers', href: ROUTES.collection('bestsellers') },
        { label: 'Sale', href: ROUTES.collection('sale') },
      ],
    },
    {
      title: 'Shop by occasion',
      links: [
        { label: 'Everyday', href: ROUTES.collection('everyday') },
        { label: 'Festive', href: ROUTES.collection('festive') },
        { label: 'Wedding', href: ROUTES.collection('wedding') },
        { label: 'Work', href: ROUTES.collection('work') },
      ],
    },
  ],
  tiles: [
    {
      label: 'The Festive Edit',
      href: ROUTES.collection('festive'),
      imageLabel: 'The Festive Edit · 4:5',
    },
    {
      label: 'Bridal Lehengas',
      href: ROUTES.collection('wedding'),
      imageLabel: 'Bridal Lehengas · 4:5',
    },
  ],
};

export const FOOTER_LINKS: MegaMenuColumn[] = [
  {
    title: 'Shop',
    links: [
      { label: 'All Products', href: ROUTES.shop },
      { label: 'Kurti', href: ROUTES.collection('kurti') },
      { label: 'Lehenga', href: ROUTES.collection('lehenga') },
      { label: 'Saree', href: ROUTES.collection('saree') },
      { label: 'New In', href: ROUTES.collection('new-arrivals') },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'Contact us', href: ROUTES.contact },
      { label: 'Shipping', href: ROUTES.page('shipping') },
      { label: 'Returns & exchanges', href: ROUTES.page('returns') },
      { label: 'Size guide', href: ROUTES.page('size-guide') },
      { label: 'FAQ', href: ROUTES.page('faq') },
    ],
  },
  {
    title: 'About',
    links: [
      { label: 'Our story', href: ROUTES.page('about') },
      { label: 'The craft', href: ROUTES.page('craft') },
      { label: 'Careers', href: ROUTES.page('careers') },
    ],
  },
];

/** lucide-react icon names used by the mobile tab bar. */
export type TabBarIcon = 'Home' | 'LayoutGrid' | 'Search' | 'User' | 'ShoppingBag';

export type TabBarItem = {
  label: string;
  icon: TabBarIcon;
  /** Fallback destination; also used for the active state. */
  href: string;
  /** Opens an overlay instead of navigating when JS is available. */
  action?: 'menu' | 'search' | 'cart';
};

export const TAB_BAR: TabBarItem[] = [
  { label: 'Home', icon: 'Home', href: ROUTES.home },
  { label: 'Shop', icon: 'LayoutGrid', href: ROUTES.shop, action: 'menu' },
  { label: 'Search', icon: 'Search', href: ROUTES.search, action: 'search' },
  { label: 'Account', icon: 'User', href: ROUTES.account },
  { label: 'Bag', icon: 'ShoppingBag', href: ROUTES.cart, action: 'cart' },
];

/* ------------------------------------------------------------------ Content */

export type Announcement = {
  text: string;
  /** Used below md where the full line would wrap. */
  short: string;
};

export const ANNOUNCEMENTS: Announcement[] = [
  {
    text: 'Complimentary shipping on orders above ₹[AMOUNT]',
    short: 'Free shipping above ₹[AMOUNT]',
  },
  {
    text: 'Easy returns and exchanges within [X] days',
    short: 'Easy [X]-day returns',
  },
];

/* Read directly (inlined at build) so client bundles do not pull in env.ts and zod. */
export const INSTAGRAM_HANDLE = process.env.NEXT_PUBLIC_INSTAGRAM_HANDLE?.trim() || '[instaid]';

/** True once a real handle is configured (not the "[instaid]" placeholder). */
export const INSTAGRAM_CONFIGURED = !/^\[.*\]$/.test(INSTAGRAM_HANDLE);

/** Profile URL, or "#" until the handle is configured. */
export const INSTAGRAM_URL = INSTAGRAM_CONFIGURED
  ? `https://instagram.com/${INSTAGRAM_HANDLE.replace(/^@/, '')}`
  : '#';

/**
 * How to reach the shop. Replace each [bracketed] value with the real one: every link,
 * the contact page and its structured data follow (see lib/contact.ts). Phone numbers need
 * the country code; openingHours for search engines want "Mo-Sa 10:00-19:00".
 */
export const CONTACT = {
  whatsapp: '[+91 00000 00000]',
  phone: '[+91 00000 00000]',
  email: '[hello@yourdomain]',
  hours: '[Mon–Sat, 10am–7pm IST]',
  replyTime: '[X] hours',
  studio: {
    line1: '[Studio address line]',
    line2: '[City, State PIN]',
    /** A Google Maps link for "Get directions". */
    mapsUrl: '#',
  },
};

export const SITE_NAME = "Kaushal's";

export const BRAND_LINE = '[Brand line — one sentence about Kaushal’s indo-western craft]';

export type SocialNetwork = 'instagram' | 'facebook' | 'pinterest' | 'youtube' | 'whatsapp';

export const SOCIAL_LINKS: { network: SocialNetwork; label: string; href: string }[] = [
  { network: 'instagram', label: `Instagram ${INSTAGRAM_HANDLE}`, href: INSTAGRAM_URL },
  { network: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/' },
  { network: 'pinterest', label: 'Pinterest', href: 'https://www.pinterest.com/' },
  { network: 'youtube', label: 'YouTube', href: 'https://www.youtube.com/' },
];

export const PAYMENT_METHODS = ['UPI', 'VISA', 'MASTERCARD', 'RUPAY', 'NETBANKING'] as const;

/* ---------------------------------------------------------------- Commerce */

/** Placeholder: free shipping applies at or above this subtotal (₹). */
export const FREE_SHIPPING_THRESHOLD = 2999;

/** Mobile home: quick category chips under the hero. */
export const QUICK_CATEGORY_CHIPS: (NavLink & { active?: boolean; sale?: boolean })[] = [
  { label: 'All', href: ROUTES.shop, active: true },
  { label: 'Kurti', href: ROUTES.collection('kurti') },
  { label: 'Lehenga', href: ROUTES.collection('lehenga') },
  { label: 'Saree', href: ROUTES.collection('saree') },
  { label: 'New In', href: ROUTES.collection('new-arrivals') },
  { label: 'Sale', href: ROUTES.collection('sale'), sale: true },
];

/* ----------------------------------------------------------------- Account */

/** The wishlist lives outside /account; the marker keeps Account active in the tab bar. */
export const ACCOUNT_NAV: NavLink[] = [
  { label: 'Overview', href: ROUTES.account },
  { label: 'Orders', href: ROUTES.orders },
  { label: 'Addresses', href: ROUTES.addresses },
  { label: 'Profile', href: ROUTES.profile },
  { label: 'Wishlist', href: `${ROUTES.wishlist}?from=account` },
];

/* -------------------------------------------------------------- Help pages */

/** Sidebar (lg) and pills (below) on the content pages. `short` is the pill label. */
export const HELP_NAV: (NavLink & { short?: string })[] = [
  { label: 'About us', short: 'About', href: ROUTES.page('about') },
  { label: 'Contact', href: ROUTES.contact },
  { label: 'Shipping', href: ROUTES.page('shipping') },
  { label: 'Returns & exchanges', short: 'Returns', href: ROUTES.page('returns') },
  { label: 'Size guide', href: ROUTES.page('size-guide') },
  { label: 'FAQ', href: ROUTES.page('faq') },
  { label: 'Privacy policy', short: 'Privacy', href: ROUTES.page('privacy') },
  { label: 'Terms', href: ROUTES.page('terms') },
];

/* ------------------------------------------------------------- Route config */

/** Route prefixes that render their own sticky action bar, so the mobile tab bar hides. */
export const TAB_BAR_HIDDEN_ROUTES: string[] = [
  '/products/',
  ROUTES.cart,
  '/shop',
  ROUTES.search,
  `${ROUTES.orders}/`, // an order, not the list
];

/**
 * Hidden routes whose page can bring the tab bar back with a [data-show-tab-bar] marker:
 * an empty bag, an unknown order, and /search without results (no Sort | Filter bar there).
 */
export const TAB_BAR_RESTORABLE_ROUTES: string[] = [
  ROUTES.cart,
  ROUTES.search,
  `${ROUTES.orders}/`,
];

/* ------------------------------------------------------------------ Search */

/** Suggestion phrases matched against the typed query (Shopify predictive search later). */
export const SEARCH_SUGGESTIONS = [
  'kurti sets',
  'kurti with dupatta',
  'cotton kurti',
  'chanderi kurti',
  'festive kurti sets',
  'silk saree',
  'banarasi saree',
  'organza saree',
  'bridal lehenga',
  'lehenga for wedding',
  'festive lehenga',
  'gold zari',
];

export const POPULAR_SEARCHES = ['Festive', 'Bridal lehenga', 'Silk saree'];

export const TRENDING_SEARCHES = ['Festive kurti sets', 'Bridal lehenga', 'Chanderi', 'Gold zari'];

export const SEARCH_MIN_CHARS = 2;
