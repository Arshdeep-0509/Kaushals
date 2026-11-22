# Kaushal's — storefront

Headless e-commerce storefront for **Kaushal's**, an Indian indo-western womenswear brand (kurti,
lehenga, saree). Clean, editorial, luxury; mobile first. Built with Next.js (App Router, Cache
Components), React 19, TypeScript, Tailwind CSS v4 and shadcn/ui on Radix. Commerce data will come
from the Shopify Storefront API; until then a typed mock data layer serves the same shapes.

- Brand and design rules: [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md)
- Folder structure and conventions: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Motion system: [docs/MOTION.md](docs/MOTION.md)
- QA report (breakpoints, accessibility, Lighthouse, known gaps): [docs/QA.md](docs/QA.md)
- Design blueprint (source of truth for layout): https://claude.ai/artifact/PWYqpdj8WWFZ5rTEPg7Ck2
  (Desktop / Tablet / Mobile pages). A local export can live in `docs/blueprints/` (git-ignored).

## Run it

Requirements: Node 20+ (`.nvmrc`), pnpm.

```bash
pnpm i
cp .env.example .env.local   # mock data works out of the box
pnpm dev                     # http://localhost:3000
```

Useful pages: `/` (home), `/styleguide` (tokens, primitives, components, motion; noindex).

## Environment variables

| Variable                          | Purpose                                                               |
| --------------------------------- | --------------------------------------------------------------------- |
| `USE_MOCK_DATA`                   | `true` (default) serves `src/lib/data/mock`; `false` uses Shopify     |
| `SHOPIFY_STORE_DOMAIN`            | e.g. `your-store.myshopify.com` (required when `USE_MOCK_DATA=false`) |
| `SHOPIFY_STOREFRONT_ACCESS_TOKEN` | Storefront API token (required when `USE_MOCK_DATA=false`)            |
| `SHOPIFY_API_VERSION`             | Storefront API version, default `2025-10`                             |
| `SHOPIFY_REVALIDATION_SECRET`     | Verifies Shopify webhooks on `/api/revalidate`                        |
| `NEXT_PUBLIC_SITE_URL`            | Canonical origin for metadata, sitemap and JSON-LD                    |
| `NEXT_PUBLIC_INSTAGRAM_HANDLE`    | Instagram handle; shows `[instaid]` and links to `#` until set        |

Variables are validated with zod in `src/lib/env.ts` (server only).

## Switching from mock data to Shopify

1. Set `USE_MOCK_DATA=false`, `SHOPIFY_STORE_DOMAIN` and `SHOPIFY_STOREFRONT_ACCESS_TOKEN` in `.env.local`.
2. Implement the methods of `shopifyProvider` in `src/lib/data/shopify/client.ts` (GraphQL queries in
   `src/lib/data/shopify/queries/`), mapping responses to the types in `src/lib/types.ts`
   (use `toCardData` for product cards).
3. Nothing else changes: pages and components only import from `@/lib/data`, and both sources
   implement the same `DataProvider` contract. Results are cached with `use cache` and tagged
   (`CACHE_TAGS`) for revalidation from the Shopify webhook at `/api/revalidate`.

## Scripts

| Script                              | What it does                                                                              |
| ----------------------------------- | ----------------------------------------------------------------------------------------- |
| `pnpm dev`                          | Development server                                                                        |
| `pnpm build` / `pnpm start`         | Production build / server                                                                 |
| `pnpm lint`                         | ESLint (Next, TypeScript, Prettier-compatible; data-layer and barrel-import rules)        |
| `pnpm typecheck`                    | `next typegen && tsc --noEmit`                                                            |
| `pnpm format` / `pnpm format:check` | Prettier with the Tailwind plugin                                                         |
| `pnpm test:e2e`                     | Playwright on mobile, tablet and desktop against a production build (port 3200)           |
| `pnpm analyze`                      | Turbopack bundle analyzer (`ANALYZE=true pnpm build --webpack` for @next/bundle-analyzer) |
| `pnpm qa:audit`                     | Responsive + axe audit and screenshots to `qa/screens/` (needs `pnpm start -p 3100`)      |
| `pnpm qa:lighthouse`                | Lighthouse mobile + desktop for `/` and `/styleguide` (needs `pnpm start -p 3100`)        |

First run of the e2e tests: `pnpm exec playwright install chromium` (or set `PW_CHANNEL=msedge` /
`chrome` to use an installed browser).

## Folder overview

```
src/
  app/            Routes, layout, metadata (sitemap, robots, icon), server actions (app/actions)
  components/
    ui/           shadcn primitives restyled to the brand
    common/       Shared building blocks (ImagePlaceholder, ProductCard, SectionHeading, …)
    layout/       Site chrome (header, menus, search, cart drawer, footers, tab bar, SiteShell)
    home/         Home page sections
    motion/       Motion system (Reveal, Stagger, ImageReveal, Crossfade, presets)
    cart/         Temporary client cart store
  hooks/          useMediaQuery, useScrollDirection, useMounted
  lib/            data layer, types, constants, env, design tokens, utils, validation, schemas
tests/            Playwright specs
scripts/          QA scripts (audit, accessibility, Lighthouse)
docs/             Brief, architecture, motion, QA
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for every folder, the data-layer rule and naming
conventions.
