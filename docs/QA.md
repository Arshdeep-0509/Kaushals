# Kaushal's — QA report

Finishing pass before the Shopify integration (2026-12-18), on a **production build** with mock
data. The first audit (home page and chrome, 2026-11-22) is kept as an appendix at the end.

| Tool                                                   | What it checks                                                                               |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `pnpm test`                                            | Unit tests (Vitest), incl. every route's metadata (`src/app/metadata.test.ts`)               |
| `pnpm test:e2e`                                        | Playwright on mobile (iPhone 13), tablet (iPad Mini, 768) and desktop (1440×900)             |
| `tests/journeys/*.spec.ts`                             | The six shopping journeys, on all three projects                                             |
| `tests/qa.spec.ts`                                     | No sideways scroll at 360–1920 and landscape 844×390; axe on every public route              |
| `tests/visual.spec.ts`                                 | Visual baselines (`toHaveScreenshot`, threshold 0.2) for 11 pages × 3 projects               |
| `node scripts/lighthouse.mjs [--cpu=N] <url> <paths…>` | Lighthouse mobile + desktop; `--cpu` calibrates the mobile CPU slowdown to the host (see §5) |
| `node scripts/js-budget.mjs <url>`                     | Compressed JavaScript per route until network idle, against the 170 KB budget                |
| `node scripts/qa-audit.mjs` / `qa-a11y.mjs`            | Screenshots per width, touch targets, keyboard walkthrough (first audit)                     |

## 1 · Visual QA against the blueprints

Every page was built against its artboards (docs/blueprints, exported from the canvas) in its own
prompt and checked with screenshots at 390 / 834 / 1440; this pass re-checked each against the
artboard markup (section order, columns, ratios, spacing, type sizes, colours, sticky bars,
sheets) and locked the result in visual baselines. Tablet runs at 768 in the e2e project and at
834 in the listing / search tablet specs.

| Artboard                                                       | Route                                          | Width | Status  | Notes                                                                                             |
| -------------------------------------------------------------- | ---------------------------------------------- | ----- | ------- | ------------------------------------------------------------------------------------------------- |
| desktop/Main                                                   | `/`                                            | 1440  | Matches | Hero full-bleed under the transparent header; sections in artboard order; baseline `home-desktop` |
| tablet/THome                                                   | `/`                                            | 834   | Matches | Rails for New Arrivals, 3-up categories                                                           |
| mobile/MHome                                                   | `/`                                            | 390   | Matches | Quick category chips under the hero; tab bar                                                      |
| desktop/MegaMenu · tablet/TMenu · mobile/MMenu                 | header menus                                   | all   | Matches | Mega menu on hover/click, tablet side menu, mobile full-screen menu with disclosures              |
| desktop/Search · tablet/TSearch · mobile/MSearch               | overlay + `/search`                            | all   | Matches | 4 / 3 / 2 product columns in the overlay; no-results state per the States board                   |
| desktop/Shop                                                   | `/shop/kurti`                                  | 1440  | Matches | Sidebar filters (280px), 3–4 column grid, title row with sort                                     |
| tablet/TShop                                                   | `/shop/kurti`                                  | 834   | Matches | Sticky toolbar (Filters, chips, sort), filter drawer, 3 columns                                   |
| mobile/MShop · MSort · MobileFilters                           | `/shop/kurti`                                  | 390   | Matches | 2 columns, fixed Sort \| Filter bar, sort sheet, two-pane filter sheet                            |
| desktop/Product                                                | `/products/…`                                  | 1440  | Matches | 2-up gallery grid, sticky buy panel (≤ 480px), facts, accordions, recommendations                 |
| tablet/TProduct                                                | `/products/…`                                  | 834   | Matches | Stacked gallery beside the panel                                                                  |
| mobile/MProduct                                                | `/products/…`                                  | 390   | Matches | Own top bar, carousel with dashes, sticky buy bar                                                 |
| desktop/SizeGuide · TSizeGuide · MSizeGuide                    | size guide dialog / sheet, `/pages/size-guide` | all   | Matches | Dialog md+, bottom sheet mobile; unit toggle; table scrolls in its own box                        |
| desktop/CartDrawer                                             | bag drawer                                     | 1440  | Matches | Free-shipping meter, lines with steppers, Undo row                                                |
| desktop/Cart · tablet/TCart · mobile/MCart                     | `/cart`                                        | all   | Matches | Summary card md+; mobile top bar, price details, checkout bar                                     |
| desktop/Checkout · TCheckout · MCheckout                       | `/checkout` (preview)                          | all   | Matches | Preview of Shopify's checkout; production uses `checkoutUrl` (SHOPIFY_CHECKOUT_BRANDING.md)       |
| desktop/Login · TLogin · MLogin                                | `/account/login`                               | all   | Matches | Email, then the 6-digit code                                                                      |
| desktop/Account · TAccount · MAccount                          | `/account` and sections                        | all   | Matches | Sidebar lg, tabs md, tiles mobile; baseline `account-overview`                                    |
| desktop/OrderDetail · TOrderDetail · MOrderDetail              | `/account/orders/[id]`                         | all   | Matches | Tracker 4 across md+, vertical timeline mobile, actions bar; baseline `order-detail`              |
| desktop/Contact · TContact · MContact                          | `/pages/contact`                               | all   | Matches | Options row / column, form card, studio card                                                      |
| desktop/Page · TPage · MPage                                   | `/pages/[handle]`                              | all   | Matches | Hero, help sidebar lg / pills, FAQ, steps, tables; baseline `faq`                                 |
| desktop/NotFound · TNotFound · MNotFound                       | any unknown URL                                | all   | Matches | 104 / 132 / 160px numeral, desktop copy line, 3-column buttons on mobile                          |
| desktop/States · TStates · MStates                             | `/styleguide/states`, live states              | all   | Matches | Skeletons, empty states, zoom, toasts, notify me                                                  |
| shared/Header · Footer · ProductCard; mobile/MTabBar · MFooter | every page                                     | all   | Matches | —                                                                                                 |

Deliberate differences from the artboards (all recorded in docs/CONSISTENCY.md): page action
buttons are 52px (artboards mix 48 / 50 / 54); breadcrumbs added on search, content, contact and
account pages; counts say "pieces"; `<main>` is at least one screen tall, so on short pages the
footer starts below the fold.

### Widths and landscape

`tests/qa.spec.ts` loads 18 routes (home, listings incl. filtered, product, search incl. no
results, bag, wishlist, content pages, contact, sign in, both 404s) at each width and fails on any
page-level sideways scroll.

| Width  | 360  | 414  | 768  | 1024 | 1280 | 1920 | 844×390 landscape                                             |
| ------ | ---- | ---- | ---- | ---- | ---- | ---- | ------------------------------------------------------------- |
| Result | Pass | Pass | Pass | Pass | Pass | Pass | Pass: hero CTA on screen, gallery fits, size guide sheet fits |

## 2 · End-to-end journeys

`tests/journeys/`, all passing on **mobile, tablet and desktop**.

| #   | Journey      | Steps                                                                                                                                                                                                                                                                               |
| --- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Browse & buy | home → Kurti tile → Ivory + M (sidebar / drawer / sheet) → price low–high → cheapest piece → colour + size → add (drawer md+, toast mobile) → bag → WELCOME10 → checkout preview with PIN autofill → pay → thank-you → the order is listed after signing in with the checkout email |
| 2   | Search       | overlay → "lehnga" → Enter → results → a product → back restores `/search?q=lehnga` with its results                                                                                                                                                                                |
| 3   | Wishlist     | two hearts on a listing + one on a product → `/wishlist` → move to bag through the size picker → remove + Undo → share link                                                                                                                                                         |
| 4   | Account      | sign in (000000) → overview → order #1047 tracker → buy again → add an address (PIN autofill) → set default → edit profile → sign out                                                                                                                                               |
| 5   | Help         | footer → FAQ → search → contact form, bridal topic → sent                                                                                                                                                                                                                           |
| 6   | Edge cases   | sold-out size → notify me; no filter matches → remove the suggested filter; unknown product → not-found (noindex); offline banner                                                                                                                                                   |

## 3 · Accessibility

- **axe** (wcag2a/aa, 21a/aa): no serious or critical violations on every public route at mobile and
  desktop (`tests/qa.spec.ts`), on every signed-in account page (`tests/account.spec.ts`), checkout,
  search, wishlist, contact and content pages (their own specs). Fixed: the 404 page's decorative
  numeral (gold-deep on ivory, 2.6:1) is now CSS generated content; the h1 carries the message.
- **Keyboard**: journeys 1 and 4 are keyboard-operable end to end. Covered by specs that drive
  them with the keyboard: filters and sort (`listing.spec.ts`: Tab / Space / Enter, focus kept on
  the sort control), colour and size radios with arrow keys (`buy-panel.spec.ts`), the drawer and
  sheets (Esc closes, focus returns to the opener), the code input typed digit by digit
  (`auth.spec.ts`), address sheet focus on the first invalid field (`account.spec.ts`). This pass
  was scripted; a manual pass with a screen reader on real devices is still recommended before
  launch.
- **Names and roles** (asserted through role-based locators in the specs): hero carousel
  (`region`, roledescription carousel, "Show slide N", pause button); filters (`complementary`
  "Filters", groups per facet, checkboxes with counts, `dialog` drawer / sheet with tabs); size and
  colour (`radiogroup` with `radio`s, "XS, sold out"); quantity steppers ("Increase quantity",
  "Decrease quantity" buttons, live total); sheets and dialogs (named `dialog` / `alertdialog`);
  toasts (Sonner's "Notifications" region, polite); offline banner and loading skeletons
  (`status`).
- **Colour contrast** of every text token pair in use:

| Pair                         | Used for                        | Ratio         | Result                                                                |
| ---------------------------- | ------------------------------- | ------------- | --------------------------------------------------------------------- |
| brown on ivory               | body text, headings             | 9.22:1        | AA                                                                    |
| brown on white               | cards, drawers, forms           | 10.15:1       | AA                                                                    |
| brown on sand                | order summary, chips            | 8.31:1        | AA                                                                    |
| brown on gold-soft           | text on image placeholders      | 7.38:1        | AA                                                                    |
| brown-soft on ivory          | secondary text                  | 5.61:1        | AA                                                                    |
| brown-soft on white          | secondary text on cards         | 6.18:1        | AA                                                                    |
| placeholder-ink on gold-soft | placeholder captions            | 5.52:1        | AA                                                                    |
| ivory on brown               | primary buttons, footer, toasts | 9.22:1        | AA                                                                    |
| gold on brown                | toast actions, icons on brown   | 4.83:1        | AA                                                                    |
| gold-soft on brown           | toast descriptions              | 7.38:1        | AA                                                                    |
| ivory on espresso            | hero copy                       | 12.32:1       | AA                                                                    |
| ivory on night               | zoom dialog                     | 16.44:1       | AA                                                                    |
| sale on ivory / white        | sale prices, errors             | 6.11 / 6.73:1 | AA                                                                    |
| white on sale                | Sale badge                      | 6.73:1        | AA                                                                    |
| success on ivory             | success text                    | 5.46:1        | AA                                                                    |
| success on success-bg        | success notes                   | 4.91:1        | AA                                                                    |
| sold-out on white            | sold-out size chips             | 4.63:1        | AA                                                                    |
| gold-deep on ivory           | decorative icons, ornament      | 2.56:1        | Decorative only (not text, not a control); functional icons are brown |

## 4 · Rendering and caching

| Route                                                      | Mode (build)                       | Revalidate                                             |
| ---------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------ |
| `/`, `/styleguide`, `/sitemap.xml`                         | static (○)                         | 5 min (`catalog` profile) + webhook tags               |
| `/shop`, `/shop/[collection]`, `/products/[handle]`        | prerendered shell + streamed (◐)   | 5 min + tags; all collections and products prerendered |
| `/pages/[handle]`                                          | prerendered                        | 5 min + `page:{handle}`                                |
| `/pages/contact`, `/account/login`                         | static shell                       | —                                                      |
| `/cart`, `/checkout`, `/account/*`, `/search`, `/wishlist` | dynamic (per request, in Suspense) | never cached                                           |

Listing metadata now depends on the route only, so it is in the prerendered `<head>`; filtered
pages with two or more groups get `X-Robots-Tag: noindex, follow` from `src/proxy.ts`.

## 5 · Performance

Production build, local server, Lighthouse 12 (Playwright Chromium). **Calibration**: this host
benchmarked at **BI ≈ 830–1,090** today (2,500 at the first audit: the machine is in a slower
power state), and Lighthouse's default 4× CPU slowdown assumes a fast host. The mobile runs below
use `--cpu=1.7` so the emulated phone matches the one used in the first audit (BI / slowdown ≈
550). Desktop runs are unthrottled.

| Page          | Preset              | Performance | Accessibility | Best Practices | SEO          | LCP   | CLS | TBT    |
| ------------- | ------------------- | ----------- | ------------- | -------------- | ------------ | ----- | --- | ------ |
| `/`           | mobile (calibrated) | 73          | 100           | 100            | 100          | 4.9 s | 0   | 390 ms |
| `/`           | desktop             | 96          | 100           | 100            | 100          | 1.2 s | 0   | 100 ms |
| `/shop/kurti` | mobile (calibrated) | 71          | 100           | 100            | 100          | 5.0 s | 0   | 390 ms |
| `/shop/kurti` | desktop             | 87          | 100           | 100            | 100          | 1.3 s | 0   | 250 ms |
| `/products/…` | mobile (calibrated) | 75          | 100           | 100            | 100          | 4.8 s | 0   | 320 ms |
| `/products/…` | desktop             | 94          | 100           | 100            | 100          | 1.2 s | 0   | 150 ms |
| `/cart`       | mobile (calibrated) | 76          | 100           | 100            | 66 (noindex) | 4.8 s | 0   | 300 ms |
| `/cart`       | desktop             | 97          | 100           | 100            | 66 (noindex) | 1.1 s | 0   | 80 ms  |

Uncalibrated (4× on this slow host) the same mobile runs score 48–59: compare like with like.

Targets: Accessibility ≥ 95 — **met** (100). Best Practices ≥ 95 — **met** (100). SEO ≥ 95 —
**met** on indexable pages (100; the bag is noindex by design, 66). CLS < 0.1 — **met** after the
fixes below. LCP < 2.5 s — met on desktop (1.0–1.3 s), **not met** in the simulated mobile model
(4.7–5.0 s). Mobile Performance ≥ 90 — **not met** (see §7).

Fixed in this pass:

- **CLS 0.12 (product, desktop) and 0.12 (bag, mobile)**: the footer started on screen while the
  shorter skeleton showed, then jumped. `<main>` is now at least one screen tall. On the bag, the
  route's `loading.tsx` skeleton did not carry the "own mobile header" marker, so the site header
  showed until the page streamed in; the bag and product skeletons now render it.
- **Listing SEO 91**: the description was streamed metadata (outside `<head>` for browsers).
  Listing metadata no longer reads the query string, so it is prerendered in `<head>`; noindex for
  2+ filter groups moved to an `X-Robots-Tag` header.
- **Startup JavaScript**: the toaster (Sonner) loads on the first interaction instead of at idle,
  and the analytics debug overlay's code only with `?debug=analytics` (it loaded on every mock
  page). Home: 341 → 260 KB.

JavaScript per route (compressed, until network idle, `scripts/js-budget.mjs`):

| Route     | `/` | `/shop/kurti` | product | `/search` | `/cart` | `/wishlist` | FAQ | contact | sign in |
| --------- | --- | ------------- | ------- | --------- | ------- | ----------- | --- | ------- | ------- |
| KB (gzip) | 260 | 397           | 348     | 396       | 355     | 392         | 327 | 340     | 327     |

**Budget (170 KB) not met.** React DOM (72 KB) and the Next runtime (44 KB) are 116 KB on their
own; the providers every page mounts (session, bag, wishlist, consent, analytics, motion features)
and Radix primitives in the shell make up most of the rest. Zoom, size guide, consent
preferences, overlays (menus, search, bag drawer), Sonner and the debug overlay are code-split
and load on first use.

Images: every `next/image` has `sizes` (or `fill` + `sizes`); `preload` only on the first hero
slide and the first product gallery image (the LCP candidates).

## 6 · Code health

- ESLint clean, TypeScript strict, no `any` (no escape hatches needed).
- **Removed**: `@hookform/resolvers` (only the styleguide used it, which also put zod into a
  client bundle; it now uses `lib/validation`). depcheck reports nothing else (its four hits are
  config-only packages: Tailwind, PostCSS, Prettier plugin, tw-animate-css).
- **Console**: only development-guarded logs remain (and the mock sign-in code, development only).
  Guarded: the newsletter stub and the search overlay's error log.
- **TODOs**: four, all `TODO(shopify)` pointing at docs/SHOPIFY_INTEGRATION_PLAN.md.
- **Unit coverage of `src/lib`**: 76% statements, 73% branches, 71% functions, 76% lines
  (`pnpm vitest run --coverage --coverage.include='src/lib/**'`).
- **Error boundaries**: every route that reads server data has one: `(site)/error.tsx` for all
  storefront pages (plus segment boundaries for shop, products, cart, search, account sections
  and order detail), `app/error.tsx` (checkout, layout errors) and `global-error.tsx`.
- **New**: `/api/revalidate` verifies Shopify's HMAC and expires cache tags per topic
  (`lib/webhooks.ts`, unit-tested); per-area Shopify switch `SHOPIFY_AREAS` (`lib/data/areas.ts`).

## 7 · Open risks and known gaps

1. **Mobile Lighthouse Performance 71–76** (calibrated; target 90) and **JS 260–400 KB per route**
   (target 170). Startup cost is framework JavaScript plus hydrating the providers and the
   client-heavy cards. Next steps, by expected gain: make `ProductCard` a server component with
   small client islands (wishlist heart, quick add, image slider); mount the session, wishlist
   and consent providers' UI lazily; move Radix out of the always-loaded header and footer
   (native `<details>` / CSS where possible); re-measure on a deployed preview with PageSpeed
   Insights (real network ordering, field data for INP).
2. **Simulated mobile LCP 4.7–5.0 s**: Lighthouse chains the LCP (hero title, product image
   placeholder) behind all startup scripts on a local server. Expect real photography to become
   the LCP element (already marked for preload).
3. **Visual baselines are Windows renders** (`*-win32.png`). CI on Linux needs its own baselines
   (`--update-snapshots` once in CI) or a Docker image matching local rendering.
4. **Manual screen-reader pass** on real devices (VoiceOver iOS, TalkBack) not yet done.
5. **Mock-only behaviour** to replace: cart totals and discount codes, sign-in codes, newsletter,
   back in stock and contact delivery (docs/SHOPIFY_INTEGRATION_PLAN.md).
6. **Streaming metadata**: dynamic pages (search, account) still stream their metadata for
   browsers; crawlers in Next's bot list get it in `<head>`. They are all noindex.

---

## Appendix · First audit (home page and chrome, 2026-11-22)

(`pnpm build && pnpm start`). Date: 2026-11-22. Tooling lives in `scripts/` and `tests/`;
artefacts (screenshots, Lighthouse JSON) are written to `qa/` (git-ignored).

| Command                                                   | What it does                                                                                                                                                   |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test:e2e`                                           | Playwright on mobile (iPhone 13), tablet (iPad Mini) and desktop (1440×900)                                                                                    |
| `node scripts/qa-audit.mjs <url>`                         | Overflow, clipped rails, uneven grid rows, header jumps, landscape hero; screenshots to `qa/screens/<width>.png`; axe on `/` and `/styleguide` at 390 and 1440 |
| `node scripts/qa-a11y.mjs <url>`                          | Touch targets under 44px and the full keyboard walkthrough                                                                                                     |
| `node scripts/lighthouse.mjs [--devtools] <url> <paths…>` | Lighthouse mobile + desktop (simulated, or applied throttling with `--devtools`)                                                                               |
| `pnpm analyze`                                            | Turbopack bundle analyzer (`ANALYZE=true pnpm build --webpack` for @next/bundle-analyzer)                                                                      |

#### 1 · Breakpoints

| Width             | Overflow | Text clipping | Grid rows | Rails reach the edge | Hero text vs controls/header | Tab bar clear    | Header height stable | Result                                                                                             |
| ----------------- | -------- | ------------- | --------- | -------------------- | ---------------------------- | ---------------- | -------------------- | -------------------------------------------------------------------------------------------------- |
| 360               | none     | none          | even      | yes                  | clear                        | yes              | yes                  | **Pass**                                                                                           |
| 390               | none     | none          | even      | yes                  | clear                        | yes              | yes                  | **Pass**                                                                                           |
| 414               | none     | none          | even      | yes                  | clear                        | yes              | yes                  | **Pass**                                                                                           |
| 768               | none     | none          | even      | yes                  | clear                        | n/a (no tab bar) | yes                  | **Pass**                                                                                           |
| 834               | none     | none          | even      | yes                  | clear                        | n/a              | yes                  | **Pass**                                                                                           |
| 1024              | none     | none          | even      | yes                  | clear                        | n/a              | yes                  | **Pass**                                                                                           |
| 1280              | none     | none          | even      | yes                  | clear                        | n/a              | yes                  | **Pass**                                                                                           |
| 1440              | none     | none          | even      | yes                  | clear                        | n/a              | yes                  | **Pass**                                                                                           |
| 1920              | none     | none          | even      | yes                  | clear                        | n/a              | yes                  | **Pass** (content centred at max 1440; hero, section bands and the Instagram strip are full-bleed) |
| 844×390 landscape | none     | none          | —         | yes                  | clear                        | —                | yes                  | **Pass** (hero 354px, CTA bottom 371 < 390)                                                        |

Fixed in this pass:

- **Landscape phones**: 844px wide counts as tablet, so the hero was 900px tall and the CTA off-screen.
  The hero is now `min(cap, 100svh − 36px announcement bar)` at every breakpoint, and a `short:`
  variant (max-height 500px) compacts the hero copy.
- **Header CLS (0.061 on desktop)**: the prerendered header fallback (solid, in flow) was swapped
  for the transparent one (zero height) during streaming. Transparency is now pure CSS keyed on a
  page marker (`<TransparentHeader />` + `:root:has([data-header-transparent])`), so fallback and
  live header are identical. CLS is 0 at every width.
- **Header after a restored scroll position** stayed transparent until the next scroll event;
  `useScrollDirection` now syncs the position on mount.

#### 2 · Accessibility (WCAG 2.1 AA)

**axe (@axe-core/playwright, wcag2a/2aa/21a/21aa):** 0 violations on `/` and `/styleguide` at 390 and
1440 (also asserted in `tests/home.spec.ts` on all three projects).

Fixed: `label-content-name-mismatch` (serious) on the Instagram tiles — the placeholder caption chip
now sits outside the link, so the link's name ("Reel on Instagram") contains all its visible text.

| Check                                 | Result                                                                                                                                                                |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One H1 per page                       | Pass — home H1 is the active hero title; 404 H1 "This page has slipped away"                                                                                          |
| Heading order                         | Pass — h1 → h2 per section → h3 card names                                                                                                                            |
| Icon buttons labelled                 | Pass — every icon button/link has `aria-label`                                                                                                                        |
| Focus visible                         | Pass — 2px gold-deep ring on all 105 desktop / 77 mobile tab stops                                                                                                    |
| Focus trap + return in sheets/dialogs | Pass — Radix trap; `UIProvider.restoreFocus` returns focus to the opener (e2e)                                                                                        |
| Skip link                             | Pass — first tab stop, jumps to `#main` (44px tall when focused)                                                                                                      |
| Carousel controls                     | Pass — region `aria-roledescription="carousel"`, slides labelled "N of 3", "Show slide N" with `aria-current`, pause/play button, polite live region for user changes |
| Contrast                              | Pass — gold text only on brown (4.8:1); brown-soft on ivory 5.6:1; Lighthouse a11y 100                                                                                |
| Touch targets ≥ 44px                  | Pass — 24px announcement arrows, 40px chips and footer links now have 44px hit areas                                                                                  |
| Form errors announced                 | Pass — errors linked with `aria-describedby`, `aria-invalid`; success uses `role="status"`                                                                            |
| Reduced motion                        | Pass — see docs/MOTION.md (no transforms, hero text static, no autoplay)                                                                                              |

#### Keyboard walkthrough of `/`

Desktop 1440 (105 stops, all with a focus ring):

1. Skip to content
2. Announcements — Previous message, Next message
3. Header — Shop (mega menu; Enter opens and focuses "All Products", Esc returns), New In, About,
   Kaushal's (home), Search, Account, Wishlist, Bag
4. Hero — Shop the collection, View lookbook, Show slide 1–3, Pause slideshow, Previous slide, Next slide
5. Shop by Category — Kurti, Lehenga, Saree tiles
6. New Arrivals — View all, then per card: card link → Add to wishlist → in-stock size buttons
7. Our craft — Discover our story
8. Shop by Occasion — Everyday, Festive, Wedding, Work
9. Bestsellers — View all, then cards (as above)
10. Through Our Lens — [instaid] link, the strip (scrollable list), 6 tiles, Previous posts, Next posts
11. Newsletter — email field, Subscribe
12. Footer — Kaushal's, Shop/Help/About links, newsletter field + Subscribe, social links, Privacy, Terms

Mobile 390 (77 stops): Skip link → Announcements → Header (Open menu, Kaushal's, Search, Bag) → Hero
(Shop the collection, Show slide 1–3, Pause) → Quick categories (6 chips) → Shop by Category → New
Arrivals (cards: link → wishlist) → Our craft → Shop by Occasion → Bestsellers → View all bestsellers →
Through Our Lens (handle, strip, tiles, Follow on Instagram) → Newsletter → Footer (newsletter,
Shop/Help/About disclosures, socials, Privacy, Terms) → Tab bar (Home, Shop, Search, Account, Bag).

#### 3 · Performance

Production build, `/` statically prerendered (`○ /`, revalidate 1h). Lighthouse 12, Playwright
Chromium 159, local server, benchmark index ≈ 2,500.

| Page                         | Preset                      | Performance        | Accessibility | Best Practices | SEO                     | LCP           | CLS   | TBT        |
| ---------------------------- | --------------------------- | ------------------ | ------------- | -------------- | ----------------------- | ------------- | ----- | ---------- |
| `/`                          | mobile (simulated)          | **81–86** (5 runs) | 100           | 100            | 100                     | 3.7–4.0 s     | 0     | 200–290 ms |
| `/`                          | mobile (applied throttling) | 86–87              | 100           | 100            | 100                     | **1.3–2.2 s** | 0.001 | 380–490 ms |
| `/`                          | desktop                     | **99–100**         | 100           | 100            | 100                     | 0.8 s         | 0     | 0–10 ms    |
| `/styleguide`                | mobile (simulated)          | 87                 | 100           | 100            | 63 (noindex, by design) | 3.6 s         | 0     | 210 ms     |
| `/styleguide`                | desktop                     | 99                 | 100           | 100            | 63 (noindex)            | 0.9 s         | 0     | 10 ms      |
| `/pages/about` (chrome only) | mobile (simulated)          | 89–90              | —             | —              | —                       | 3.4 s         | 0     | 140 ms     |

Targets: Accessibility, Best Practices, SEO ≥ 95 — **met**. CLS < 0.1 — **met** (0). LCP < 2.5 s —
**met under applied throttling** (1.3–2.2 s), not under Lighthouse's simulated model (3.7–4.0 s).
**Mobile Performance ≥ 90 — not met (81–86).** INP: interactions are handled in short tasks
(no field data locally); TBT is the lab proxy.

What was done (start → end: 84 → 81–86 mobile is within run-to-run noise; script weight
291 → 231 KiB; desktop 100 → 99–100; desktop CLS 0.061 → 0):

- **Barrel imports removed**: a server component importing from `@/components/common` (etc.) made
  every `'use client'` module in that barrel a client reference, so every page shipped the product
  card, Sonner and the overlays. All imports now target the component file; ESLint forbids barrels.
- **Overlays code-split**: menus, search and cart drawer load on first open (or after the first
  interaction, never during load). Cmd/Ctrl+K lives in `UIProvider`.
- **Toasts on demand**: `notify()` mounts Sonner's Toaster the first time it is needed.
- **No zod in the browser**: client forms use `src/lib/validation.ts`; server actions validate with
  zod (`src/lib/schemas.ts`, `server-only`). `constants.ts` no longer imports `env.ts`.
- **Motion**: `LazyMotion` + `m` components with the feature bundle loaded asynchronously.
- **Fonts**: only weights in use (Playfair 400 normal + italic, Jost 400/500), `display: swap`.
- **Smaller DOM/hydration**: New Arrivals renders one list (rail below lg, grid at lg) instead of
  two; mega-menu content renders only while open; the mobile footer uses native `<details>`.
- Tried and reverted: `experimental.inlineCss` (duplicated ~80 KB of CSS into the RSC payload,
  no gain) and per-section `<Suspense>` boundaries (with Cache Components they stream, CLS 2.9).

Why mobile Performance stays below 90: the remaining cost is framework JavaScript (React DOM ≈ 70 KiB
and the Next runtime ≈ 46 KiB compressed, ~800 ms of simulated evaluation) plus hydration. A page with
only the site chrome already scores 89–90. Lighthouse's simulated LCP chains the hero title behind all
startup scripts because, on a local server, scripts finish before the first paint; with applied
throttling LCP is 1.3–2.2 s. See "Known gaps" for next steps.

Images: no real photography yet. Hero slide 1 is the only `preload` image (when URLs exist), hero
media uses `<picture>` art direction, and every `next/image` passes `sizes` (product cards:
`(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw`; rails and grids pass their own widths).

#### 4 · SEO and metadata

- Root metadata: `metadataBase` from `NEXT_PUBLIC_SITE_URL`, title template `%s · Kaushal's`,
  description placeholder, Open Graph and Twitter (`summary_large_image`) defaults, `themeColor`
  ivory, placeholder "K" icon (`src/app/icon.tsx`, generated from tokens).
- Home: `Organization` + `WebSite` JSON-LD with `SearchAction` → `/search?q={search_term_string}`.
- `sitemap.xml`: home, shop, 10 collections, 16 products, contact and 9 content pages (38 URLs).
- `robots.txt`: disallows `/styleguide`, `/api/`, `/account`. `/styleguide` is also `noindex`.
- 404: `noindex, follow`.

#### 5 · Automated tests

`pnpm test:e2e` — 39 tests (29 run, 10 skipped by design: device-specific cases only run on their
project). All pass on **mobile**, **tablet** and **desktop**.

#### 6 · Known gaps

1. **Mobile Lighthouse Performance 81–86 (target 90).** Next steps, in order of expected gain:
   convert `ProductCard` to a server component with small client islands (wishlist, quick add);
   render the Instagram strip and newsletter form without hydration until they enter the viewport;
   re-measure on PageSpeed Insights / a staging URL (real network ordering) once deployed.
2. **Placeholder content**: copy, prices and imagery are mock data; LCP will become the hero image
   once photography exists (slide 1 is already marked for preload).
3. **Skip link** measures 32×24 while visually hidden (it is 44px tall when focused) — reported by
   the touch-target scan as a false positive.
4. **No real backend**: newsletter and cart are stubs (server action logs a masked email; cart is
   local), as planned until the Shopify integration.
5. **Not covered by this audit**: product, collection, cart, account and content pages are stubs.
