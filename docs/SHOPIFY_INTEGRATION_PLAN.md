# Kaushal's — Shopify integration plan

The storefront runs entirely on mock data today (`USE_MOCK_DATA=true`). This document lists
everything the Shopify integration has to replace, what to set up in Shopify first, and how
to switch over one area at a time. Read with [ARCHITECTURE.md](ARCHITECTURE.md) (the
data-layer rule), [SHOPIFY_CHECKOUT_BRANDING.md](SHOPIFY_CHECKOUT_BRANDING.md) and the
mapping comments in `src/lib/data/provider.ts`.

**Ground rules**

- Pages and components only import from `@/lib/data` (ESLint enforces it). The integration
  replaces `src/lib/data/shopify/client.ts` (today a stub that throws) and the cart and auth
  internals; no page or component changes.
- Every Shopify response is mapped to our types (`src/lib/types.ts`, `lib/cart/types.ts`,
  `lib/account/types.ts`). Cards go through `toCardData`.
- APIs: **Storefront API** (GraphQL, public token, version `SHOPIFY_API_VERSION`, default
  `2025-10`) for catalogue, search, cart and pages; **Customer Account API** (OAuth, per
  customer token) for sign-in, profile, addresses, orders and the wishlist metafield.

## 1 · Data-layer functions

Areas are the units you switch on with `SHOPIFY_AREAS` (section 4). Cache: catalogue and
content functions use `'use cache'` with the `catalog` profile (revalidate 300s, expire 1 day,
`next.config.ts`) plus the tags below; customer data is never cached.

| Function                                                                  | Area     | Mock today                                  | Shopify target                                                                                              | Scopes (Storefront unless noted)                                                  | Fields used                                                                                                                                                                             | Cache tags                                       | Notes                                                                                                 |
| ------------------------------------------------------------------------- | -------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `getHomeContent`                                                          | content  | `mock/home.ts`                              | `metaobjects(type: "home_section")` + `collection(handle)` for New Arrivals / Bestsellers                   | `unauthenticated_read_metaobjects`, `unauthenticated_read_product_listings`       | hero slides (desktop/tablet/mobile media, eyebrow, title, italic word, CTA), section copy, categories, occasions, editorial, promises, Instagram posts                                  | `home`, `products`, `collections`                | Instagram posts stay a metaobject list until a feed integration exists.                               |
| `getCollections`                                                          | catalog  | `mock/collections.ts`                       | `collections(first: 50)` with metafields `custom.kind`, `custom.parent`, `custom.listing`                   | `unauthenticated_read_product_listings`                                           | handle, title, description, image, kind, parent, default sort, lead/hidden filter groups, eyebrow, card badge                                                                           | `collections`                                    | Handles must match section 2.                                                                         |
| `getCollection`                                                           | catalog  | `mock/collections.ts`, `mock/products.ts`   | `collection(handle) { products(filters, sortKey, reverse, first, after) { filters … nodes … } }`            | `unauthenticated_read_product_listings`, `unauthenticated_read_product_inventory` | see provider.ts: ListingState → `ProductFilter[]`, filter counts, pageInfo, `ProductCard` fragment                                                                                      | `collections`, `collection:{handle}`, `products` | Use each filter value's `input` JSON. `page=N` fetches `first: N*24`.                                 |
| `getCollectionNeighbours`                                                 | catalog  | `mock/collections.ts`                       | derived from `getCollections` (parent / siblings)                                                           | —                                                                                 | parent, siblings for the sub-category chips                                                                                                                                             | `collections`                                    | No extra request.                                                                                     |
| `getProduct`                                                              | catalog  | `mock/products.ts`                          | `product(handle) { … variants(first: 100) … metafields(identifiers: […]) … }`                               | `unauthenticated_read_product_listings`, `unauthenticated_read_product_inventory` | title, productType, descriptionHtml, images (+ `altText` colour tag), variants (Colour/Size options, price, compareAtPrice, quantityAvailable, image), the metafields in section 2, seo | `products`, `product:{handle}`                   | `quantityAvailable` needs the inventory scope. Sanitise `descriptionHtml` (already done server-side). |
| `getProductHandles`                                                       | catalog  | `mock/products.ts`                          | `products(first: 250)` paginated, handles only                                                              | `unauthenticated_read_product_listings`                                           | handle                                                                                                                                                                                  | `products`                                       | Used by `generateStaticParams` and the sitemap.                                                       |
| `getSizeChart`                                                            | catalog  | `mock/size-charts.ts`                       | `metaobject(handle: {type: "size_chart", handle: productType})`                                             | `unauthenticated_read_metaobjects`                                                | rows per size in inches and cm, notes                                                                                                                                                   | `products`                                       | One chart per product type.                                                                           |
| `getPage`                                                                 | content  | `mock/pages.ts`                             | `page(handle) { title body seo { … } updatedAt metafield(custom.blocks) }`                                  | `unauthenticated_read_content`, `unauthenticated_read_metaobjects`                | title, eyebrow, body HTML (sanitised), blocks (steps, FAQ groups, size tables, image band)                                                                                              | `page:{handle}`                                  | Shopify sends no `pages/*` webhook: add a Flow or revalidate on deploy.                               |
| `getCardsByHandles`                                                       | catalog  | `mock/products.ts`                          | `nodes(ids:)` after a handle → id lookup, or `products(query: "handle:a OR handle:b")`                      | `unauthenticated_read_product_listings`                                           | `ProductCard` fragment                                                                                                                                                                  | `products`                                       | Recently viewed, wishlist, recommendations.                                                           |
| `getVariants`                                                             | catalog  | `mock/products.ts`                          | `nodes(ids: [variant gids])`                                                                                | `unauthenticated_read_product_inventory`                                          | id, availableForSale, quantityAvailable, price, product handle                                                                                                                          | none (`minutes`)                                 | Cart validation and wishlist availability.                                                            |
| `getRecommendationsFor`                                                   | catalog  | `mock/products.ts` (shared occasion)        | `productRecommendations(productHandle:, intent: COMPLEMENTARY / RELATED)`                                   | `unauthenticated_read_product_listings`                                           | `ProductCard` fragment                                                                                                                                                                  | `products`                                       | Complete the Look = COMPLEMENTARY (Search & Discovery app), You May Also Like = RELATED.              |
| `searchProducts`                                                          | search   | `mock/products.ts` + `lib/search`           | `search(query, types: [PRODUCT], productFilters, sortKey, …)`                                               | `unauthenticated_read_product_listings`                                           | totalCount, productFilters, pageInfo, nodes                                                                                                                                             | none (`minutes`)                                 | No CREATED / BEST_SELLING sort keys on search (see provider.ts).                                      |
| `predictiveSearch`                                                        | search   | `mock/products.ts` + `lib/search`           | `predictiveSearch(query, limit: 6, types: [QUERY, COLLECTION, PRODUCT])` + `search(first: 0)` for the total | `unauthenticated_read_product_listings`                                           | queries, collections, products, totalCount                                                                                                                                              | none (`minutes`)                                 | Synonyms (`lehnga` → `lehenga`) move to Search & Discovery.                                           |
| `getCustomer`                                                             | customer | `mock/customer.ts`                          | Customer Account API `customer { … addresses defaultAddress }`                                              | Customer Account API: `customer-account-api:full`                                 | id, names, email, phone, marketing state, WhatsApp preference (metafield), addresses, default                                                                                           | never cached                                     | Token from the session cookie (lib/auth).                                                             |
| `updateCustomer`                                                          | customer | `mock/customer.ts`                          | `customerUpdate`, `customerEmailMarketingSubscribe/Unsubscribe`, `metafieldsSet` (WhatsApp)                 | Customer Account API                                                              | firstName, lastName, phone, acceptsMarketing, whatsappUpdates                                                                                                                           | —                                                | Server actions call `refresh()` afterwards.                                                           |
| `createAddress` / `updateAddress` / `deleteAddress` / `setDefaultAddress` | customer | `mock/customer.ts`                          | `customerAddressCreate` / `Update` / `Delete`, `defaultAddress: true`                                       | Customer Account API                                                              | names, phone, address1, address2 (landmark, locality), city, zoneCode, zip, territoryCode IN                                                                                            | —                                                | PIN autofill (`lib/india.ts`) stays client-side.                                                      |
| `getOrders` / `getOrder`                                                  | customer | `mock/customer.ts`                          | `customer { orders(first, after, query, sortKey: PROCESSED_AT, reverse: true) }`, `order(id)`               | Customer Account API                                                              | number, processedAt, totals, line items, fulfillments + tracking, returns, cancelledAt                                                                                                  | never cached                                     | Route id = numeric part of the gid. "Packed" needs a fulfillment event or tag.                        |
| `loadWishlist` / `syncWishlist`                                           | wishlist | `mock/customer.ts` (in-memory per customer) | customer metafield `custom.wishlist` (JSON list of handles): read in `customer`, write with `metafieldsSet` | Customer Account API                                                              | handles, newest first                                                                                                                                                                   | never cached                                     | Device-only details (colour) stay in localStorage.                                                    |

### Server actions and other server code

| Code                                                                                                                                                     | Area     | Mock today                                                                                     | Shopify target                                                                                                                                                    | Notes                                                                                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `actions/cart.ts` (`getCart`, `addToCart`, `updateLine`, `removeLine`, `applyDiscountCode`, `removeDiscountCode`, `updateNote`) via `lib/cart/server.ts` | cart     | cart in the `kaushals_cart` cookie, totals in `lib/cart/math.ts`, codes WELCOME10 / FESTIVE500 | `cartCreate`, `cartLinesAdd`, `cartLinesUpdate`, `cartLinesRemove`, `cartDiscountCodesUpdate`, `cartNoteUpdate`, `cart(id)`; store only the cart id in the cookie | Scopes `unauthenticated_write_checkouts`, `unauthenticated_read_checkouts`. Totals come from `cost`; discounts from Shopify discount codes. |
| Checkout (`useCheckout` → `goToCheckout`)                                                                                                                | cart     | `/checkout` preview + `actions/checkout.ts`                                                    | redirect to `cart.checkoutUrl`                                                                                                                                    | The preview routes 404 once mock data is off. Brand the checkout per SHOPIFY_CHECKOUT_BRANDING.md.                                          |
| `actions/auth.ts` (`requestCode`, `verifyCode`, `signOut`), `lib/auth`, `proxy.ts`                                                                       | auth     | email code (mock store, master code `000000`), jose session cookie                             | Customer Account API OAuth (authorization code + PKCE); keep our session cookie, holding the customer access token and refresh token                              | The login page becomes a redirect to Shopify's hosted sign-in (it already uses email codes). `safeNextPath` keeps working.                  |
| `actions/newsletter.ts`                                                                                                                                  | customer | logs a masked email                                                                            | `customerCreate` with `acceptsMarketing` (Storefront) or a marketing app                                                                                          | Scope `unauthenticated_write_customers`.                                                                                                    |
| `actions/back-in-stock.ts`                                                                                                                               | catalog  | validates and succeeds                                                                         | a back-in-stock app (or Flow + a customer metafield)                                                                                                              | Keep the zod schema.                                                                                                                        |
| `actions/contact.ts`                                                                                                                                     | content  | validates, honeypot, 3s fill time                                                              | Shopify contact form endpoint, an email service, or Shopify Inbox                                                                                                 | Keep the bot guards.                                                                                                                        |
| `app/api/revalidate`                                                                                                                                     | —        | **done**: verifies the HMAC, maps topics to tags                                               | webhooks below                                                                                                                                                    | Needs `SHOPIFY_REVALIDATION_SECRET`.                                                                                                        |

## 2 · Shopify setup

### Products (CSV / admin)

- **Type** (`productType`): `Kurti`, `Lehenga` or `Saree`.
- **Options**: `Colour` (option 1), `Size` (option 2). Sizes `XS S M L XL XXL Free size`.
- **Images**: 3:4, five per colour (Front, Back, Detail, Side, Model). Set each image's **alt
  text** to `{Colour} · {View}`: the gallery groups images by colour from it.
- **Tags**: sub-collection chips use tags (`kurti-set`, `co-ord`).
- **SEO**: title and description per product (fallback: `{title} · {type}`).

| Metafield (namespace `custom`) | Type                          | Used for                                | Filter |
| ------------------------------ | ----------------------------- | --------------------------------------- | ------ |
| `fabric`                       | single line text (list)       | facts, Fabric filter                    | yes    |
| `fit`                          | single line text              | facts, Fit filter                       | yes    |
| `collar`                       | single line text              | facts                                   | no     |
| `sleeve`                       | single line text              | facts, Sleeve filter                    | yes    |
| `occasion`                     | list of single line text      | facts, Occasion filter, recommendations | yes    |
| `discount_band`                | single line text (`10`…`70`)  | Discount filter (kept in sync by Flow)  | yes    |
| `work_type`                    | single line text              | facts, Work type filter                 | yes    |
| `neck_type`                    | single line text              | facts, Neck filter                      | yes    |
| `set_contents`                 | single line text              | facts (kurti sets)                      | no     |
| `blouse_included`              | single line text (`Yes`/`No`) | facts, Blouse included filter (sarees)  | yes    |
| `saree_length`                 | single line text              | facts, Saree length filter              | yes    |
| `pattern`                      | single line text              | facts                                   | no     |
| `care`                         | multi-line text               | Fabric & care accordion                 | no     |

### Metaobjects

- **`colour_swatch`**: `name` (matches the Colour option value), `hex`. Shown as dots on cards and
  as swatches in the Colour filter (Search & Discovery can use it for swatches).
- **`size_chart`**: handle = product type (`kurti`, `lehenga`, `saree`); rows of size, bust, waist,
  hip, length (inches; cm is computed), and notes.
- **`home_section`** / **`hero_slide`**: hero slides (media per breakpoint, eyebrow, title, italic
  word, CTA label + link), section headings and copy, editorial block, promises,
  Instagram posts.
- **Page blocks** (`page_block`): steps, FAQ groups, size tables, image band, referenced from the
  page metafield `custom.blocks`.

### Collections (handles must match)

`all` (or use `/shop` without a collection), `kurti`, `lehenga`, `saree`, `new-arrivals`,
`bestsellers`, `sale`, `everyday`, `festive`, `wedding`, `work`, `kurti-sets`, `co-ords`.
Collection metafields: `custom.kind` (`root`, `category`, `curated`, `occasion`, `sub`),
`custom.parent` (handle), `custom.listing` (JSON: default sort, lead and hidden filter groups,
eyebrow, card badge).

### Search & Discovery

Enable filters in this order (the storefront shows them in its own order, but matching keeps
the admin readable): Category (product type), Price, Colour (option), Size (option), Discount
(`discount_band`), Fabric, Occasion, Sleeve, Fit, Neck, Work type, Saree length, Blouse
included, Availability. Add the synonyms from `src/lib/search/normalize.ts` (`lehnga`,
`lehanga`, `lengha` → `lehenga`, …) and complementary products for Complete the Look.

### Customer accounts

- Settings → Customer accounts: **new customer accounts** (email code sign-in).
- Headless channel → Customer Account API: register the storefront URLs as callback / logout
  URLs and JavaScript origins (production, preview, `http://localhost:3000`).
- Customer metafields: `custom.wishlist` (JSON), `custom.whatsapp_updates` (boolean); grant the
  Customer Account API read/write access to both.

### Checkout

Brand values and steps: [SHOPIFY_CHECKOUT_BRANDING.md](SHOPIFY_CHECKOUT_BRANDING.md). Discount
codes `WELCOME10` (10% off) and `FESTIVE500` (₹500 off over ₹4,999) exist only in the mock.

### Webhooks → `/api/revalidate`

Settings → Notifications → Webhooks (JSON, latest version), URL
`https://<domain>/api/revalidate`, signed with the app secret (= `SHOPIFY_REVALIDATION_SECRET`):
`products/create`, `products/update`, `products/delete`, `collections/create`,
`collections/update`, `collections/delete`, `inventory_levels/update`, `metaobjects/update`
(and `/create`, `/delete`). Topic → tags: `src/lib/webhooks.ts`.

## 3 · Environment variables

| Variable                                   | Local (`.env.local`)    | Vercel preview  | Vercel production     | Notes                                                |
| ------------------------------------------ | ----------------------- | --------------- | --------------------- | ---------------------------------------------------- |
| `USE_MOCK_DATA`                            | `true`                  | `true`          | `false` at launch     | Previews stay on mock data.                          |
| `SHOPIFY_AREAS`                            | empty                   | empty           | e.g. `catalog,search` | Areas on Shopify while integrating; empty = all.     |
| `SHOPIFY_STORE_DOMAIN`                     | optional                | optional        | required              | `kaushals.myshopify.com`                             |
| `SHOPIFY_STOREFRONT_ACCESS_TOKEN`          | optional                | optional        | required              | Headless channel, public token.                      |
| `SHOPIFY_API_VERSION`                      | `2025-10`               | `2025-10`       | `2025-10`             | Bump deliberately.                                   |
| `SHOPIFY_REVALIDATION_SECRET`              | empty                   | empty           | required              | Webhook signing secret.                              |
| `SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID` (new) | —                       | —               | required for `auth`   | Add to `env.ts` with the auth integration.           |
| `SESSION_SECRET`                           | optional                | set (32+ chars) | required (32+ chars)  | Signs the session cookie. Different per environment. |
| `NEXT_PUBLIC_SITE_URL`                     | `http://localhost:3000` | the preview URL | `https://<domain>`    | Canonicals, sitemap, Open Graph.                     |
| `NEXT_PUBLIC_MAPS_EMBED_URL`               | optional                | optional        | the studio map        | https only.                                          |
| `NEXT_PUBLIC_INSTAGRAM_HANDLE`             | `[instaid]`             | `[instaid]`     | the real handle       |                                                      |

## 4 · Switching over safely

`USE_MOCK_DATA=false` turns every area to Shopify. `SHOPIFY_AREAS` narrows it: only the
listed areas use Shopify, the rest stay on mock data (`src/lib/data/areas.ts`;
`provider(area)` in `src/lib/data/index.ts`). Go one area at a time, each on a preview
deployment first:

1. **catalog** (collections, products, cards, variants, size charts, recommendations), then
   compare listing counts, filter counts and product pages against the mock-era e2e journeys.
2. **search** (search + predictive search; Search & Discovery synonyms in place).
3. **content** (home metaobjects, pages).
4. **cart** (Storefront Cart API; `lib/cart/server.ts` checks `usesShopify('cart', env)`), then
   checkout via `checkoutUrl`. Place a test order with a Bogus Gateway.
5. **auth** (Customer Account API OAuth), then **customer** (profile, addresses, orders) and
   **wishlist** (metafield). These three go together.
6. Remove `SHOPIFY_AREAS` (all areas on Shopify), keep `USE_MOCK_DATA=false`, delete the
   mock-only routes' preview code paths when nothing references them.

After each step: `pnpm test` (the mock tests keep guarding the mappers), the journeys in
`tests/journeys/` against the preview URL, and Lighthouse on home, listing, product and bag.

## 5 · First five steps

1. **Shopify admin**: create the products' metafield definitions, the `colour_swatch`,
   `size_chart` and home metaobject definitions, and the 13 collections with the handles above;
   import products with alt text `{Colour} · {View}` on every image.
2. **Headless channel**: create the Storefront token (scopes in section 1) and the Customer
   Account API client; set the preview environment's variables with `USE_MOCK_DATA=false`,
   `SHOPIFY_AREAS=catalog`.
3. **Implement the catalog area** in `src/lib/data/shopify/client.ts`: a typed `storefront()`
   fetch helper (GraphQL, `cache: 'no-store'`, errors mapped), the `ProductCard` and `Product`
   fragments in `./queries`, and `getCollections`, `getCollection`, `getProduct`,
   `getProductHandles`, `getCardsByHandles`, `getVariants`, `getSizeChart`,
   `getRecommendationsFor`. Add mapper unit tests beside the mock ones.
4. **Webhooks**: subscribe the topics in section 2 to `/api/revalidate` on the preview domain
   and confirm a product edit shows up within seconds (tags) and otherwise within 5 minutes.
5. **Verify catalog on the preview**: run `tests/journeys/browse-and-buy.spec.ts` up to the
   bag and the listing / product specs against the preview URL, compare filter counts with
   Shopify admin, then move on to `search`.
