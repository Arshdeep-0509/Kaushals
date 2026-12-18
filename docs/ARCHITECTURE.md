# Kaushal's — Architecture

Next.js 16 (App Router, Cache Components + Partial Prefetching), React 19, TypeScript strict,
Tailwind CSS v4, shadcn/ui on Radix. Read [PROJECT_BRIEF.md](PROJECT_BRIEF.md) for brand rules.
Design reference: `docs/blueprints/` (local only, git-ignored).

## File tree

```
src/
  proxy.ts                  Guards /account and sets X-Robots-Tag on filtered listings (Next 16's
                            name for middleware.ts). See "Sign-in" below.
  app/                      Routes (App Router). Pages stay thin: fetch via lib/data, render components.
    layout.tsx              Root layout: fonts, globals.css, <Providers> (no chrome). Title template
                            "%s · Kaushal's". Chrome comes from the two route groups below.
    template.tsx            Re-mounts per navigation; page transition lands here (Prompt 7).
    not-found.tsx           Unmatched URLs: 404 UI inside SiteFrame (it renders outside (site)).
    (site)/                 The storefront. layout.tsx = SiteFrame (SiteShell + tab-bar padding);
                            not-found.tsx for notFound() in site pages. Holds every route below
                            (page.tsx = Home, shop, products, cart, search, account, pages,
                            styleguide). The group adds nothing to URLs.
    (print)/                account/orders/[id]/invoice: a printable page with no site chrome.
    (checkout)/             Checkout PREVIEW (USE_MOCK_DATA only, else 404): own minimal layout
                            (wordmark + bag link, no footer/tab bar). checkout/ (form + summary),
                            checkout/thank-you/ (mock order). In production these are Shopify's
                            checkout and order status page; see docs/SHOPIFY_CHECKOUT_BRANDING.md.
    sitemap.ts, robots.ts   sitemap.xml (data layer + content pages) and robots.txt.
    og-default.png/         Route handler: the 1200×630 brand share card (next/og), the Open Graph /
                            Twitter fallback. Every route's metadata comes from buildMetadata()
                            (lib/seo.ts); metadata.test.ts checks each route.
    icon.tsx                Placeholder "K" favicon generated from the design tokens.
    globals.css             Design tokens (@theme), shadcn semantic vars, base layer, type/layout utilities.
    fonts.ts                next/font: Playfair Display (--font-playfair), Jost (--font-jost).
    styleguide/             Internal, noindex. Tokens + primitives showcase (primitives.tsx is its client half).
    shop/page.tsx           All Products (the "all" collection).
    shop/[collection]/      Any collection: kurti, lehenga, saree, new-arrivals, bestsellers, sale, occasions.
                            loading.tsx (ListingSkeleton) and error.tsx (retry / back to all
                            products) here and in shop/. Per-collection behaviour lives in data:
                            `Collection.kind` and `Collection.listing` (default sort, lead and
                            hidden filter groups, eyebrow, card badge).
    shop/listing-metadata.ts  Shared generateMetadata (route only, so it is in the prerendered <head>):
                            canonical without params. 2+ filter groups: X-Robots-Tag noindex
                            from src/proxy.ts (lib/listing/robots.ts).
    products/[handle]/      Product detail.
    search/                 Search results (?q=): the listing layout over searchProducts; empty q
                            shows trending + categories, no matches the no-results state. noindex.
    cart/                   Bag page (reads the cart cookie in <Suspense>, seeds CartProvider) +
                            loading.tsx. The drawer lives in components/layout.
    account/                login/ (public), and (protected)/. Its (sections)/ group has
                            layout.tsx (greeting + sidebar on lg, tabs on md, nothing on mobile)
                            around the overview, orders/, addresses/ and profile/. orders/[id]/
                            sits beside it with its own frame (OrderFrame). All have loading.tsx
                            and error.tsx (retry).
    pages/contact/          Contact options, form and studio (static shell; the form streams in).
    pages/[handle]/         Content pages listed in INFO_PAGES (about, craft, careers, shipping, returns,
                            size-guide, faq, privacy, terms), all prerendered. See "Content pages".
    api/revalidate/         Shopify webhook → revalidateTag (stub, returns 200).
    actions/                Server actions ('use server') for client components: search.ts
                            (predictiveSearchAction for the overlay), newsletter.ts (signup stub),
                            listing.ts (loadMoreProducts, countProducts for the staged count in
                            filter sheets; both take a ListingScope: { collection } | { search }), back-in-stock.ts
                            (requestBackInStock stub, zod-validated), products.ts
                            (getCardsForHandles for recently viewed; validates handles), cart.ts
                            (getCart, addToCart, updateLine, removeLine, applyDiscountCode,
                            removeDiscountCode, updateNote).
                            They call lib/data; clients never do.
  components/
    ui/                     shadcn primitives, restyled to the brand. Keep shadcn file names.
    providers.tsx           Client providers mounted once: LazyMotion (async features), UIProvider,
                            CartProvider, WishlistProvider, ConsentProvider (+ AnalyticsBridge,
                            VendorScripts, the ?debug=analytics overlay), RouteProgress,
                            ConnectionWatcher, LazyToaster (Sonner mounts on the first notify()).
    common/                 Shared building blocks: ImagePlaceholder, SectionHeading, Ornament, Container,
                            PriceTag, ColorDots, ProductCard, Wordmark, Breadcrumbs (+ BreadcrumbList
                            JSON-LD when given siteUrl), EmptyState, ErrorState, skeletons.
    analytics/              tracked-list (view_item_list once visible; the list context for
                            select_item), analytics-bridge (page_view, consent changes),
                            analytics-debug (?debug=analytics, dev and mock stores only),
                            vendor-scripts (GA4 / Meta Pixel slots, after consent). The layer
                            itself is lib/analytics.ts: track() pushes GA4-shaped events to
                            window.dataLayer only with analytics consent.
    layout/                 Site chrome: AnnouncementBar, Header, MegaMenu, MobileMenu, TabletMenu,
                            SearchOverlay, CartDrawer, Footer, MobileFooter, MobileTabBar, SiteShell.
                            ui-provider.tsx holds overlay state (menu | search | cart | mega) and
                            focus return; routed.tsx holds the pathname-aware pieces (see below).
    home/                   Home sections in page order: Hero, QuickCategoryChips, ShopByCategory,
                            NewArrivals, Editorial, ShopByOccasion, Bestsellers, PromiseStrip,
                            ThroughOurLens, Newsletter.
    motion/                 Motion primitives (Reveal, Stagger) and shared presets.ts.
    product/                Product page. product-page.tsx (server body: breadcrumb, gallery, buy panel
                            slot), product-provider.tsx (selected colour/size/variant + images,
                            mirrored to ?colour=&size= with router.replace; records recently
                            viewed), selection.ts (initial variant, shared with the server),
                            product-gallery (lg 2-col grid / md stack / mobile carousel with
                            dashes + counter), product-zoom (night dialog, loaded on first open)
                            + zoomable-image (click 2x, pinch, double-tap, pan), product-top-bar
                            (mobile header: back, wordmark, search, share, bag), product-skeleton.
                            buy-panel (title, price for the selected variant, pickers, Add to bag:
                            green "Added", then the cart drawer on md+ / toast on mobile; Notify
                            me for sold-out sizes, inline on md+ / sheet on mobile; mobile sticky
                            buy bar), option-pickers (colour + size radio groups), size-guide
                            (SizeGuideTable + UnitToggle exported; dialog md+, sheet mobile;
                            chart from getSizeChart), notify-me, delivery-check (placeholder).
                            Size is never preselected: only ?size= picks one.
                            product-details (facts <dl> from meta + Description / Fabric & care /
                            Size & fit / Shipping accordions; description sanitised on the server),
                            product-recommendations (Complete the Look, You May Also Like; server,
                            getCardsByHandles; hidden when empty), recently-viewed (client rail),
                            recommendation-heading. Route files: loading.tsx, not-found.tsx
                            (bestsellers). JSON-LD: lib/product-json-ld.ts (schema-dts typed).
                            Mock photos: 5 per colour (Front, Back, Detail, Side, Model),
                            `Image.colour` tags them; variant.image is its colour's Front.
    listing/                Listing pages. listing-page.tsx (server body for /shop and /shop/[collection]),
                            listing-provider.tsx (one useListingState per page, shared via context),
                            filter-group-view (one group's controls, by type; shared by every layout)
                            + filter-options / price-filter (renderers, `density` sidebar | touch),
                            filter-sidebar (lg+, instant), sort-select, applied-chips,
                            listing-results (grid, load more), listing-skeleton. Breadcrumbs
                            come from common/.
                            Below lg: listing-toolbar (tablet sticky bar / mobile sub-chips),
                            sub-category-chips, filter-drawer (tablet), filter-sheet (mobile,
                            two panes), sort-sheet, mobile-listing-bar (fixed Sort | Filter),
                            filter-sheet-parts, use-filter-sheet (open + staged + apply).
                            Sheets stage changes and apply them with router.replace over the
                            history entry they pushed, so Apply adds one entry and back closes.
                            States: listing-empty (NoMatches with the best single removal from
                            the server; CollectionEmpty with a newsletter form), expandable-text
                            (mobile "Read more" for the description and SEO block), back-to-top.
                            A collection's default sort is passed to parseListingParams and
                            serializeListingState so it never appears in the URL; server actions
                            exchange queries with the global default, so both sides agree.
    cart/                   cart-provider.tsx (client cart: server cart + useOptimistic, rollback
                            and error toast; useCart(), useCartCount() for hydration-safe badges),
                            cart-badge.tsx (gold count, pops on change), and the bag page:
                            cart-page (layouts per breakpoint, mobile top bar + checkout bar,
                            empty state), cart-line, size-switcher (popover md+ / sheet mobile),
                            cart-summary (Order Summary, mobile Price details, trust row),
                            discount-code, order-note (debounced 600ms), free-shipping (drawer,
                            card, strip), animated-value, cart-skeleton. See "Cart" below.
    search/                 search-page (server body of /search), search-field (GET form to
                            /search?q=, saves recent searches), search-no-results (States board
                            "Search — no results"; shared with the overlay). The overlay itself is
                            layout/search-overlay.tsx: combobox with aria-activedescendant over
                            suggestions, collections and products; recent-searches.ts holds
                            localStorage "kaushals:recent-searches" (max 6).
    wishlist/               wishlist-button (the heart everywhere: overlay 44px / outline square;
                            aria-pressed, pop on save, "Saved to wishlist · View" / "Removed ·
                            Undo" toasts), wishlist-badge (header / bag top bar count),
                            use-move-to-wishlist (bag page and drawer).
                            /wishlist: wishlist-page (client body: toolbar, guest notice, animated
                            grid, bulk move, empty state, recommendations; ?items=h1,h2 is a
                            read-only shared list), wishlist-card (Move to bag asks for a size in a
                            popover on md+ / sheet on mobile; Notify me when sold out),
                            wishlist-view.ts (pure: saved colour, price drop, back in stock, sort),
                            wishlist-skeleton. Layout animations load motion's domMax here only.
    auth/                   login-form (email step, code step, resend), code-input (six boxes:
                            paste and one-time-code autofill), use-sign-out.
    pages/                  content-page (picks the template: default, faq, about, size-guide;
                            HelpLayout), blocks (one component per content block), page-parts
                            (PageHero, QuestionCallout, "On this page"), help-nav (sidebar / pills),
                            faq-list (live search), size-tables, rich-text (classes for page HTML),
                            contact-options (cards, StudioCard), contact-form.
    account/                account-nav (sidebar / tabs, SignOutLink), overview (mobile tiles and
                            md+ summary cards), orders-list (md+ table, mobile cards with filter
                            pills, load more), order-card, status-pill, wishlist-summary,
                            order-detail (OrderFrame, items, summary, actions), order-tracker,
                            buy-again, invoice + print-button, address-book (optimistic delete and
                            default), address-form (AddressSheet), profile-form, account-error,
                            account-parts (AccountPageTitle, AddressLines, NoOrders),
                            account-skeletons.
  hooks/
    use-media-query.ts      SSR-safe matchMedia; useIsMobile / useIsTablet / useIsDesktop.
    use-scroll-direction.ts { direction, y }, rAF-throttled. For hide-on-scroll headers.
    use-mounted.ts          False on server and during hydration, true after.
    use-listing-state.ts    Listing filters/sort/page -> URL in a transition (push for filters and
                            sort, replace for ?page), optimistic state, isPending. Takes the
                            server-parsed state.
    use-staged-filters.ts   Local (staged) listing state for drawers/sheets + live countProducts.
    use-sheet-history.ts    Back / Android back closes a sheet (pushes a marked history entry).
  lib/
    data/
      index.ts              PUBLIC data API (server-only). The only data import for pages/components.
      provider.ts           DataProvider contract + how listing filters map to Shopify productFilters.
      mappers.ts            toCardData (card shape incl. size availability). Shared by all sources.
      mock/                 In-memory source: products.ts (48), collections.ts (13), home.ts, index.ts.
      shopify/              Storefront API source: client.ts (stub, throws), queries/ (GraphQL, later).
    listing/                Listing engine. facets.ts (vocabulary, URL values), state.ts (ListingState,
                            serialise, toggle/clear helpers, chips; client-safe), url-state.ts
                            (parseListingParams with zod; server only), filters.ts (faceted groups
                            and counts), sort.ts, pagination.ts. Unit tests: *.test.ts (Vitest).
    search/                 Mock search engine (pure, client-safe): normalize.ts (tokenise, plural
                            stemming, SYNONYMS), engine.ts (index + scoring: type > title >
                            attribute, ties by salesRank; completions; highlight segments),
                            suggestions.ts (no-results pills). The data layer's searchProducts /
                            predictiveSearch use it; Shopify's search APIs replace it (provider.ts).
    wishlist/               store.ts (pure: WishlistItem, toggle/add/remove/restore, max 100 newest
                            first, mergeWishlists for sign-in) + wishlist-provider.tsx (client
                            context on localStorage "kaushals:wishlist" via useSyncExternalStore:
                            empty server snapshot, so hearts render unfilled until mounted; the
                            storage event syncs tabs; moveToBag) + account-sync.ts (signed in).
                            Account sync: loadWishlist / syncWishlist in lib/data (mock: in
                            memory; Shopify: customer metafield custom.wishlist) via
                            app/actions/wishlist.ts, which also has getWishlistCards,
                            getWishlistProducts (card + variants) and getWishlistRecommendations.
    account/                types.ts (Customer, Address, Order… like Shopify's Customer Account API),
                            format.ts (dates in India time, order summary, filter rules).
    auth/                   session.ts (signed JWT cookie; also used by proxy.ts), server.ts
                            (getSession, startSession, endSession), session-provider.tsx
                            (useSession), codes.ts (mock codes: limits, expiry), customer.ts (mock
                            customer), next-path.ts (safeNextPath, loginHref). See "Sign-in".
    types.ts                Domain types mirroring the Shopify product CSV.
    schemas.ts              Zod schemas for server actions (server-only).
    validation.ts           Client-side form rules (no zod in the browser); keep in sync with schemas.
    constants.ts            ROUTES, INFO_PAGES, MAIN_NAV, MEGA_MENU, FOOTER_LINKS, TAB_BAR,
                            ANNOUNCEMENTS, INSTAGRAM_HANDLE/URL; re-exports breakpoints.
    env.ts                  Zod-validated environment. Shopify vars optional while USE_MOCK_DATA=true.
    utils.ts                cn() (tailwind-merge aware of our tokens), formatINR(), discountPercent().
    recently-viewed.ts      localStorage "kaushals:recently-viewed" (max 12, newest first).
    cart/                   types.ts (Cart, CartLine… mirroring the Shopify Cart), math.ts (pure:
                            cost, discount rules, clamp, free-shipping remainder; client-safe),
                            server.ts (server-only cookie repository: read, price, write).
    last-listing.ts         sessionStorage key for the last listing URL (product back button).
    sanitize-html.ts        Allow-list sanitisers: sanitizeHtml (product descriptions: text and lists),
                            sanitizePageHtml (pages: also h2, h3 and safe links), htmlToText.
    pages/                  types.ts (Page and its Block union), content.ts (prepareBody: safe HTML,
                            heading ids and table of contents; matchesFaq).
    product-json-ld.ts      schema.org Product with one Offer per variant.
    design-tokens.ts        JS mirror of the CSS tokens, plus product swatch colours.
  styles/                   Reserved. Global CSS stays in app/globals.css.
```

Barrels (`components/{common,layout,home,motion}/index.ts`) are reference lists only. **Import
components from their own file** (`@/components/common/product-card`). A barrel import makes every
`'use client'` module it re-exports part of the page's client bundle; ESLint forbids it.

## The data-layer rule

1. Pages and components get data **only** from `@/lib/data`. Importing `@/lib/data/mock`,
   `@/lib/data/shopify` or any other `@/lib/data/*` file from outside `src/lib/data` is an
   ESLint error (`no-restricted-imports`).
2. `@/lib/data` is `server-only`. Client components receive data as props from a server
   component; they never fetch it themselves.
3. Every function returns our own types from `lib/types.ts`, never raw Shopify shapes.
   Cards always take `ProductCardData` (built by `toCardData`), never a full `Product`.
4. The source is chosen by `USE_MOCK_DATA`. Both sources implement `DataProvider`, so swapping
   to Shopify changes no page code.
5. Each function is cached with `'use cache'`, `cacheLife` and `cacheTag` (`CACHE_TAGS`).
   The webhook at `/api/revalidate` will expire those tags.
6. Lookups that can miss (`getProduct`, `getCollection`) return `null`; the page calls `notFound()`.

## Routing with Cache Components

- Dynamic routes export `generateStaticParams` (at least one entry) and read `params` **inside**
  a `<Suspense>` boundary, so unlisted params get an instant shell and stream in.
  `dynamicParams` is not allowed; unknown handles call `notFound()`.
- `searchParams`, `cookies()` and `headers()` are read inside `<Suspense>` too.
- No `Date.now()`, `Math.random()` or `new Date()` during render outside `<Suspense>` + `connection()`.
- A `notFound()` inside a streamed boundary returns HTTP 200 with `<meta name="robots" content="noindex">`.
- `usePathname()` suspends in the root layout while a dynamic route's params are unknown. Site chrome
  that reads it (header variant/active link, tab bar, close-on-navigate) lives in
  `components/layout/routed.tsx` and renders inside `<Suspense>` with a pathname-free fallback.
- Client state read by components inside those boundaries must render the server value during
  hydration (`useMounted`, `useCartCount`), because they can hydrate after the state has loaded.

## Cart

- **Checkout handoff** (`lib/cart/checkout.ts`): every Checkout button calls `goToCheckout` via
  `useCheckout()`. Mock mode (`USE_MOCK_DATA`, passed to `<Providers checkoutPreview>`) opens
  the `/checkout` preview; production does `window.location.assign(cart.checkoutUrl)` to
  Shopify. Disabled for an empty bag or one with sold-out lines.
- **Preview order:** `placeOrder` (app/actions/checkout.ts) re-validates with zod, reprices the
  cart, stores a `MockOrder` in the `kaushals_last_order` cookie, clears the cart and returns
  the id for `/checkout/thank-you?order=<id>`. Production thank-you = Shopify's order status
  page, branded in Shopify admin (logo; background ivory #F8F4E6; buttons brown #5B3A1E;
  accents gold #D4AF37; headings Playfair Display; body Jost).

- **Mock now.** The httpOnly cookie `kaushals_cart` stores only the shopper's choices:
  `{ id, lines: [{ variantId, quantity }], codes, note }` (zod-validated on read). Every read
  reprices from the catalogue (`getVariants`), drops unknown or sold-out variants and clamps
  quantities to stock and 10, so a tampered cookie can never change a price. The readable
  `kaushals_cart_count` cookie lets badges show the count before the cart is fetched.
- **Why not read it in the root layout:** cookies there would make every page dynamic.
  `CartProvider` fetches the cart with `getCart()` after hydration, only when the count cookie
  is non-zero, and applies changes optimistically (`useOptimistic`); a failed action rolls
  back and toasts the error. The /cart page reads the cookie itself (inside `<Suspense>`) and
  hands the cart over with `seed()`.
- **One action at a time:** the provider queues cart actions. Each reads and rewrites the
  cookie, so two in flight together would lose one change (last write wins).
- **Sold out after adding:** such lines stay in the cart with `merchandise.available: false`;
  the bag shows "Sold out — remove to continue" and disables checkout.
- **Changing size:** `updateLine(lineId, qty, merchandiseId)`, like Shopify's `cartLinesUpdate`
  (merges into an existing line of that variant).
- **Shopify swap** (same action names and return shape, `CartActionResult`):

  | Action                                 | Storefront API                               |
  | -------------------------------------- | -------------------------------------------- |
  | getCart                                | `cart(id:)` (cart id from the cookie)        |
  | addToCart(variantId, qty)              | `cartCreate` first time, then `cartLinesAdd` |
  | updateLine(lineId, qty)                | `cartLinesUpdate`                            |
  | removeLine(lineId)                     | `cartLinesRemove`                            |
  | applyDiscountCode / removeDiscountCode | `cartDiscountCodesUpdate` (full code list)   |
  | updateNote(note)                       | `cartNoteUpdate`                             |

  Cost maps to `cart.cost` (subtotalAmount, totalAmount) and `discountAllocations`;
  `checkoutUrl` comes from the API. Mock codes: WELCOME10 (10% off), FESTIVE500 (₹500 off
  over ₹4,999). `FREE_SHIPPING_THRESHOLD` (constants) drives `remainingForFreeShipping`.

## Sign-in (mock)

- **Flow:** `/account/login` asks for an email, then a 6-digit code (`app/actions/auth.ts`:
  requestCode, verifyCode, signOut). At most 3 codes per email in 10 minutes; a code lasts 10
  minutes and locks after 5 wrong tries. `pnpm dev` logs the code and shows it in a toast.
  While USE_MOCK_DATA=true, `000000` is accepted for any email that has requested a code, so
  never put real customer data behind mock mode.
- **Session:** the httpOnly cookie `kaushals_session` is a JWT signed with `SESSION_SECRET`
  (required when USE_MOCK_DATA=false) holding `{ customerId, email, firstName }` for 30 days.
- **On the server:** `getSession()` from `lib/auth/server`, inside `<Suspense>` or a server
  action. `src/proxy.ts` only redirects page loads (signed out: to
  `/account/login?next=<path>`), so **server actions must check getSession() themselves**.
  Pass any `next` value through `safeNextPath`: it refuses addresses on other sites.
- **In the browser:** `useSession()`. The root layout must not read cookies, so the readable
  `kaushals_signed_in=1` cookie (worth nothing by itself) tells SessionProvider to fetch it.
- **Sign out** with `useSignOut()`. It loads the home page in full, because the router keeps
  visited pages in memory and account pages must not be one "Back" away.
- **Follows the session:** `cart.buyerIdentity.email` (prefills checkout) and the wishlist.
  Signed in, the account's list is the real one; the browser also stores what the account last
  held (`kaushals:wishlist-synced`), so unsent changes are replayed, not lost or overwritten
  (`lib/wishlist/account-sync.ts`). Signing out clears the device's copy.
- **Shopify:** the Customer Account API (OAuth with PKCE) replaces the two actions and
  codes.ts; the mapping is in `app/actions/auth.ts`. The UI, cookie and proxy stay.

## Account data

- `getCustomer()`, `getOrders({ after, first, filter })` and `getOrder(id)` in `@/lib/data` read
  the session themselves and return null when signed out. They are never cached, so call them
  behind loading.tsx / `<Suspense>` or in a server action. `getOrder` is also null for somebody
  else's order.
- Account pages render nothing without a session instead of redirecting: signing out renders
  them once more while the browser is already leaving. `src/proxy.ts` does the redirecting.
- **Mock accounts** (`lib/data/mock/customer.ts`): any email gets two addresses and six orders,
  one per status, dated back from today. `new…@` has none of either; `many…@` has 24 orders.
  The checkout preview's last order is added for the customer who placed it (signed in, or by
  email).
- **Changes** go through `app/actions/account.ts` (zod-validated): createAddress, updateAddress,
  deleteAddress, setDefaultAddress, updateProfile. Each calls `refresh()`, so open account pages
  show the new data. The first address is always the default, and deleting the default promotes
  the next. A new first name is signed into the session again. Mock changes live in memory until
  the server restarts. Shopify mutations are listed in `lib/data/provider.ts`.
- "Sign out of all devices" can only end this browser's session while sessions are mock cookies;
  Shopify's logout ends them all.
- The invoice's seller name, address and GSTIN are placeholders. For the legal GST invoice use a
  Shopify app; this page is a courtesy copy.
- Filters run on the server, so pages of 10 stay right; "Returns" means Returned, and
  cancelled orders show only under "All".

## Content pages

- `getPage(handle)` returns a `Page` with a `body` of typed blocks. Mock pages live in
  `lib/data/mock/pages.ts`; every sentence in [brackets] is for the client to replace.
- To add a page: add it to the mock (later: Shopify), add its handle to `INFO_PAGES`, and to
  `HELP_NAV` if it belongs in the sidebar. To add a block: extend `Block` and `PageBlock`.
- Page HTML is always sanitised by `prepareBody` before rendering. It gives each h2 an id and
  builds "On this page" from them (sidebar from xl, a disclosure below). Anchored headings use
  `anchorOffset`, so they land below the sticky header.
- **Shopify:** policies are `page.body` (one richtext block). FAQ groups, image + text, stats,
  quotes and size tables come from metaobjects in a `custom.blocks` page metafield.
- **Contact details** live once, in `CONTACT` (`constants.ts`). Every WhatsApp, phone and email
  link and the store's JSON-LD derive from it in `lib/contact.ts`; [bracketed] values are
  placeholders and are left out of the JSON-LD. The map needs `NEXT_PUBLIC_MAPS_EMBED_URL`.
- **Contact form** (`/pages/contact`, `app/actions/contact.ts`): prefilled from `?order=`,
  `?topic=` (order, returns, sizing, bridal, other) and the signed-in customer. Mock: nothing is
  delivered. With USE_MOCK_DATA=false the action refuses until a real delivery is written, so no
  message is lost behind a thank-you. Spam: a honeypot field and a 3-second minimum.

## Site chrome rules

- `SiteShell` (in the root layout) owns `<main id="main">`. Pages render a `<div>`, never `<main>`.
- Transparent header: a page renders `<TransparentHeader />` (`components/layout/transparent-header`).
  The header reads it with CSS (`:root:has([data-header-transparent])`), so the first paint is right
  and nothing shifts; JS only sets `data-solid` after 80px of scroll. Tab bar hides on
  `TAB_BAR_HIDDEN_ROUTES` (/products/_, /cart, /shop/_, /search), which render their own action
  bars. On `TAB_BAR_RESTORABLE_ROUTES` (/cart, /search) a `[data-show-tab-bar]` marker brings
  it back below md (empty bag; search without results).
- Own mobile header: a page renders `<OwnMobileHeader />` (`components/layout/own-mobile-header`)
  and its own top bar; below md the site header and announcement bar hide with
  `:root:has([data-own-mobile-header])`. Used by the product page.
- The header sets `data-hidden` while it is hidden on scroll. Sticky page toolbars sit under it
  (`top-21` on tablet) and follow it with `[:root:has(header[data-hidden])_&]:-translate-y-21`.
  Its sticky wrapper is `pointer-events-none`, so the box left behind never blocks taps.
- Open overlays through `useUI().openOverlay()`; pass `ui.restoreFocus` to the sheet/dialog
  `onCloseAutoFocus` so focus returns to the opener.
- Body has bottom padding below md for the fixed tab bar (64px + 1px border + safe area).
- Overlays (menus, search, cart drawer) are code-split in `routed.tsx` and mount on first open;
  never import them statically from a page or barrel.
- Toasts: the presets in `@/lib/toast` (or `notify()` from `@/components/ui/notify`), never
  `toast` from 'sonner'.
- Mobile bars: fixed bottom bars render `<BottomBar>` and mobile page headers `<MobileTopBar>`
  (`components/layout`); empty states render `<EmptyState>`. See docs/CONSISTENCY.md.
- Analytics: call `track()` from `@/lib/analytics` with a GA4 event name; it is a no-op
  without analytics consent. Product lists are wrapped in `<TrackedList>`.

## Performance rules

- Keep client components small and leaf-level; pass server-rendered children into them.
- No zod, `env.ts` or the data layer in client code (`schemas.ts` is `server-only`).
- Every `next/image` sets `sizes`; only the first hero slide may `preload`.
- Motion: import `m` from `motion/react-m` (LazyMotion is `strict`).
- Do not wrap page sections in `<Suspense>` for hydration splitting: with Cache Components
  they stream and shift layout.
- Check with `pnpm analyze` and `node scripts/lighthouse.mjs` (see docs/QA.md).

## Naming conventions

| Thing                | Convention                                                                                  | Example                                  |
| -------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Files and folders    | kebab-case                                                                                  | `product-card.tsx`, `use-media-query.ts` |
| Components           | PascalCase named exports                                                                    | `export function ProductCard`            |
| Hooks                | `use` + camelCase, one per file                                                             | `useScrollDirection`                     |
| Types                | PascalCase, in `lib/types.ts` unless local                                                  | `ProductCardData`                        |
| Constants            | SCREAMING_SNAKE_CASE                                                                        | `MAIN_NAV`, `ROUTES`                     |
| Route helpers        | `ROUTES.x` or `ROUTES.x(handle)`; no hard-coded paths                                       | `ROUTES.product(handle)`                 |
| Client components    | `'use client'` at the top; keep them leaf-level                                             | —                                        |
| Styling              | Tailwind utilities from our tokens; no raw hex outside `globals.css` and `design-tokens.ts` | `bg-ivory text-brown`                    |
| Icons                | lucide-react, `strokeWidth={1.4}`, `aria-hidden` when decorative                            | —                                        |
| Page-private helpers | Colocate next to the page (e.g. `styleguide/primitives.tsx`)                                | —                                        |

## Scripts

`pnpm dev` · `pnpm build` · `pnpm lint` · `pnpm typecheck` (runs `next typegen` first so
`PageProps`/`LayoutProps` route types exist) · `pnpm format` · `pnpm format:check` ·
`pnpm test` (Vitest unit tests, `src/**/*.test.ts`) · `pnpm test:e2e` (Playwright, `tests/`) · `pnpm analyze` · `pnpm qa:audit` · `pnpm qa:lighthouse`.

Other top-level folders: `tests/` (Playwright specs, `playwright.config.ts`), `scripts/` (QA
scripts), `qa/` (generated screenshots and reports, git-ignored).
