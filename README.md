# Kaushal's — storefront

Headless e-commerce storefront for **Kaushal's**, an Indian indo-western womenswear brand (kurti,
lehenga, saree). Clean, editorial, luxury; mobile first. Built with Next.js 16 (App Router, Cache
Components), React 19, TypeScript, Tailwind CSS v4 and shadcn/ui on Radix.

Every page, journey and state is built and tested on a typed **mock data layer** that serves the
same shapes the Shopify Storefront and Customer Account APIs will. The Shopify integration plan
is in [docs/SHOPIFY_INTEGRATION_PLAN.md](docs/SHOPIFY_INTEGRATION_PLAN.md).

| Document                                                               | What it covers                                                       |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md)                         | Brand, colours, fonts, breakpoints, rules                            |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)                           | File tree, data-layer rule, routing, cart, sign-in, chrome rules     |
| [docs/MOTION.md](docs/MOTION.md)                                       | Motion tokens, presets, transitions, reduced motion                  |
| [docs/CONSISTENCY.md](docs/CONSISTENCY.md)                             | Shared components and the rules every page follows                   |
| [docs/QA.md](docs/QA.md)                                               | Visual QA, journeys, accessibility, performance, known gaps          |
| [docs/SHOPIFY_INTEGRATION_PLAN.md](docs/SHOPIFY_INTEGRATION_PLAN.md)   | Every data function's Shopify target, store setup, switch-over steps |
| [docs/SHOPIFY_CHECKOUT_BRANDING.md](docs/SHOPIFY_CHECKOUT_BRANDING.md) | Branding Shopify's hosted checkout to match                          |

Design blueprint (source of truth for layout): https://claude.ai/artifact/PWYqpdj8WWFZ5rTEPg7Ck2
(Desktop / Tablet / Mobile). A local export lives in `docs/blueprints/` (reference only).

## Run it

Requirements: Node 20+ (`.nvmrc`), pnpm 10.

```bash
pnpm i
cp .env.example .env.local   # mock data works out of the box
pnpm dev                     # http://localhost:3000
```

Try: `/` (home), `/shop/kurti`, `/products/kurti-ivory-chanderi-01`, `/search?q=lehnga`, `/cart`,
`/wishlist`, `/account/login` (any email, code **000000**), `/pages/faq`, `/pages/contact`,
`/styleguide` and `/styleguide/states` (noindex), `?debug=analytics` on any page (dev and mock
stores only).

Mock data conventions: emails starting `new…@` have no orders, `many…@` have 24; discount codes
`WELCOME10` and `FESTIVE500`; checkout is a preview at `/checkout` (Shopify's hosted checkout in
production).

## Mock data and Shopify

`USE_MOCK_DATA=true` (the default) serves `src/lib/data/mock`. Pages and components import data
only from `@/lib/data` (ESLint enforces it), so switching to Shopify changes no page code.
`USE_MOCK_DATA=false` reads Shopify; `SHOPIFY_AREAS=catalog,search` limits that to some areas
while the integration lands one area at a time (`src/lib/data/areas.ts`). Catalogue and content
are cached (`use cache`, profile `catalog`: revalidate 5 minutes) and expired at once by Shopify
webhooks on `/api/revalidate`.

## Environment variables

| Variable                          | Local                   | Preview (Vercel) | Production         | Purpose                                  |
| --------------------------------- | ----------------------- | ---------------- | ------------------ | ---------------------------------------- |
| `USE_MOCK_DATA`                   | `true`                  | `true`           | `false` at launch  | Mock data or Shopify                     |
| `SHOPIFY_AREAS`                   | empty                   | empty            | while integrating  | Areas served by Shopify; empty = all     |
| `SHOPIFY_STORE_DOMAIN`            | —                       | —                | required           | `your-store.myshopify.com`               |
| `SHOPIFY_STOREFRONT_ACCESS_TOKEN` | —                       | —                | required           | Storefront API token (headless channel)  |
| `SHOPIFY_API_VERSION`             | `2025-10`               | `2025-10`        | `2025-10`          | API version                              |
| `SHOPIFY_REVALIDATION_SECRET`     | —                       | —                | required           | Verifies webhooks on `/api/revalidate`   |
| `SESSION_SECRET`                  | optional                | 32+ chars        | 32+ chars, unique  | Signs the session cookie                 |
| `NEXT_PUBLIC_SITE_URL`            | `http://localhost:3000` | the preview URL  | `https://<domain>` | Canonicals, sitemap, Open Graph, JSON-LD |
| `NEXT_PUBLIC_MAPS_EMBED_URL`      | optional                | optional         | the studio map     | Contact page map (https)                 |
| `NEXT_PUBLIC_INSTAGRAM_HANDLE`    | `[instaid]`             | `[instaid]`      | the real handle    | Instagram links                          |

Variables are validated with zod in `src/lib/env.ts` (server only); a bad value fails the build.

## Deploying (Vercel)

No `vercel.json` is needed: the framework preset builds with `pnpm build`. Set the variables
above per environment (Production / Preview / Development). Preview deployments keep
`USE_MOCK_DATA=true`, so every branch is a working, self-contained store.

## Scripts

| Script                                 | What it does                                                                       |
| -------------------------------------- | ---------------------------------------------------------------------------------- |
| `pnpm dev`                             | Development server                                                                 |
| `pnpm build` / `pnpm start`            | Production build / server                                                          |
| `pnpm lint`                            | ESLint (Next, TypeScript, Prettier-compatible; data-layer and barrel-import rules) |
| `pnpm typecheck`                       | `next typegen && tsc --noEmit`                                                     |
| `pnpm format` / `pnpm format:check`    | Prettier with the Tailwind plugin                                                  |
| `pnpm test`                            | Vitest unit tests (`src/**/*.test.ts`; add `--coverage` for the lib/ report)       |
| `pnpm test:e2e`                        | Playwright on mobile, tablet and desktop against a production build (port 3200)    |
| `pnpm analyze`                         | Turbopack bundle analyzer                                                          |
| `pnpm qa:audit` / `pnpm qa:lighthouse` | Responsive + axe audit / Lighthouse (need `pnpm start -p 3100`; see docs/QA.md)    |
| `node scripts/js-budget.mjs <url>`     | First-load JavaScript per route against the 170 KB budget                          |

First e2e run: `pnpm exec playwright install chromium` (or `PW_CHANNEL=msedge` / `chrome`).

## Testing

- **Unit** (`pnpm test`): data mappers and mock providers, listing state and facets, cart maths,
  wishlist store and sync, search normalisation, auth helpers, consent, webhooks, formatting, and
  every route's metadata (`src/app/metadata.test.ts`).
- **End to end** (`pnpm test:e2e`): feature specs per page in `tests/`, the six shopping journeys in
  `tests/journeys/`, a site-wide sweep (`tests/qa.spec.ts`: no sideways scroll from 360 to 1920px,
  axe on every route), analytics with and without consent, and visual baselines
  (`tests/visual.spec.ts`; update with `--update-snapshots` after an intended design change).

## Folder overview

```
src/
  app/            Routes (route groups (site), (checkout), (print)), metadata, server actions
  components/
    ui/           shadcn primitives restyled to the brand
    common/       Shared building blocks (ProductCard, Breadcrumbs, EmptyState, ErrorState, skeletons…)
    layout/       Site chrome (header, menus, search, bag drawer, footers, tab bar, bottom/top bars,
                  consent, offline banner, route progress)
    home/ listing/ product/ cart/ checkout/ search/ wishlist/ account/ auth/ pages/
                  Page bodies and their parts
    analytics/    Consent-gated event layer wiring, debug overlay, vendor script slots
    motion/       Motion system (Reveal, Stagger, ImageReveal, Crossfade, SharedImage, presets)
  hooks/          useMediaQuery, useScrollDirection, useMounted, useListingState
  lib/
    data/         The data layer: index.ts (public API), mock/, shopify/, areas.ts
    cart/ auth/ account/ listing/ search/ wishlist/ pages/
                  Domain logic (client-safe unless marked server-only)
    analytics.ts consent.ts seo.ts toast.ts webhooks.ts env.ts …
tests/            Playwright specs, journeys/, visual baselines
scripts/          QA tooling (audit, accessibility, Lighthouse, JS budget)
docs/             Brief, architecture, motion, consistency, QA, Shopify plans
```
