# Kaushal's — Consistency pass

What the cross-page polish pass (Prompt 30) checked, what it fixed, and the rules that now hold.
Read with [PROJECT_BRIEF.md](PROJECT_BRIEF.md), [ARCHITECTURE.md](ARCHITECTURE.md) and
[MOTION.md](MOTION.md).

## Rules

| Area               | Rule                                                                                                                                                                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout             | Pages sit in `container-site` (or `<Container>`); stacked sections use `section-y`.                                                                                                                                                                  |
| Type               | Type utilities first (`text-display`, `text-h1`–`text-h3`, `text-eyebrow`, `text-label`, `text-body`, `text-small`, `text-price`). One-off artboard sizes use the px-named scale (`text-13` = 13px, `text-fluid-34-52` = clamp). Never `text-[Npx]`. |
| Colour             | Theme tokens only (`text-brown`, `bg-ivory`, `border-gold-soft`…). No hex values in components; the values live in `globals.css` and `lib/design-tokens.ts`.                                                                                         |
| Radius             | Square by default. Only `rounded-full` (dots, switches), `rounded-pill` (chips), `rounded-input` (2px fields), `rounded-t-sheet` (bottom sheets).                                                                                                    |
| Buttons            | `<Button>` everywhere, uppercase `text-label`. Three heights: 44 (`size="sm"`, inline/compact), 52 (default: every page action), 56 (`size="lg"`, hero and buy). One primary (filled) action per view; the rest are outline or link.                 |
| Breadcrumbs        | `components/common/breadcrumbs.tsx` on listing, product, search, content, contact and account pages. Indexable pages pass `siteUrl` and get BreadcrumbList JSON-LD; noindex pages (search, account) do not.                                          |
| Mobile bottom bars | `<BottomBar>` (`components/layout/bottom-bar.tsx`): same border, shadow, safe-area padding and `md:hidden`, and it publishes `--bottom-ui-height`.                                                                                                   |
| Mobile top bars    | `<MobileTopBar>` (`components/layout/mobile-top-bar.tsx`) for pages that replace the site header below md: 56px, sticky, 44px actions, offline banner below.                                                                                         |
| Empty states       | `<EmptyState>` (`components/common/empty-state.tsx`): icon, Playfair title, one line, actions, optional four products.                                                                                                                               |
| Images             | `ImagePlaceholder` (next/image inside) with `sizes`; the hero uses `getImageProps` art direction. Product images 3:4.                                                                                                                                |
| Headings           | One `h1` per page; sections `h2`; card titles `h3`. Hidden `h2`s keep the outline whole where a visible one is missing.                                                                                                                              |
| Motion             | Durations from tokens only (`duration-(--duration-fast\|base\|slow)`), `ease-luxe`.                                                                                                                                                                  |
| Copy               | Warm and short, no exclamation marks. "Bag", never "cart"; "Sign in", never "log in"; counts in "pieces". Prices through `formatINR` ("₹ 1,234"); dates through `formatDate` ("12 Mar 2026", en-IN, India time).                                     |

## Fixed in this pass

### Type, colour, radius

- 323 arbitrary font sizes (`text-[13px]`, `text-[15px]`, `text-[clamp(…)]`, …) across 105 files
  replaced with the px-named scale and five fluid tokens (`globals.css`, registered with
  tailwind-merge in `lib/utils.ts`). `text-[10.5px]` became `text-11`.
- The wordmark's `[font-size:…]!` overrides became `<Wordmark size="compact" | "checkout">`.
- Hex values left only in comments (thank-you page, size picker) now name the tokens. No hex
  values remain in components; radii were already on tokens.

### Buttons

- Button sizes are now 44 / 52 / 56 (`sm` was 40, default and `full` were 48).
- 48, 50 and 54px action buttons (`h-12`, `h-[50px]`, `h-[54px]`) moved to 52 (`h-13`), with
  their paired inputs (newsletter, notify me). Not changed: size chips (48, a picker, not an
  action), menu rows and the discount-code field (a compact inline form).

### Shared components

- Breadcrumbs moved from `listing/` to `common/` and added to search, content pages (centred in
  the hero), contact, the account sections (client `AccountBreadcrumbs`, from the pathname) and
  order detail (md+, replacing the "All orders" back link; mobile keeps its top bar).
- Five hand-rolled fixed bars (tab bar, Sort | Filter, buy bar, bag checkout bar, order actions)
  now render `<BottomBar>`.
- Three hand-rolled mobile headers (product, bag, order detail) now render `<MobileTopBar>`; the
  bag's header gained the offline banner the others had.
- Bag, wishlist and "No orders yet" empty states now render `<EmptyState>`.
  `SearchNoResults` keeps its own layout (left-aligned on desktop with suggestion pills, per the
  States artboard); `NoMatches` and `CollectionEmpty` keep the listing's dashed frame.

### Motion

- Three hard-coded durations (`duration-150/200/500`) moved to the duration tokens.
- Back / forward navigation no longer replays the page fade (template.tsx), so a restored scroll
  position does not jump.
- Card image → product gallery morph with React `<ViewTransition>` (see MOTION.md).

### SEO

- Every route builds its metadata with `buildMetadata()` (`lib/seo.ts`): title (root template
  "%s · Kaushal's"), description, canonical, Open Graph and Twitter card, falling back to the
  generated `/og-default.png` (1200×630). Before, most routes set only a title, so shares showed
  the home page's Open Graph text.
- noindex: search, account (all), wishlist, bag, checkout, styleguide, and listings with two or
  more filter groups. `<html lang="en-IN">`.
- `src/app/metadata.test.ts` checks every route.

### Copy

- Item counts read "pieces" everywhere (listing and search headings, filter apply buttons, bag
  and wishlist labels, order summaries).
- `formatDate` / `formatDay` switched from en-GB with zero-padded days to en-IN ("7 Mar 2026").
- No lorem ipsum, "cart", "log in" or exclamation marks found in UI copy.

### Errors (follow-up from Prompt 29)

- The home newsletter form now toasts on failure and catches a failed request, like the other
  forms.

## Checking it stays this way

```sh
# Arbitrary font sizes and hex colours in components (expect nothing)
grep -rnE "text-\[[0-9.]+(px|rem)\]|text-\[clamp|font-size:" src --include=*.tsx
grep -rnE "#[0-9a-fA-F]{6}\b" src/components src/app --include=*.tsx
# Hard-coded durations (expect nothing)
grep -rnE "duration-[0-9]+\b" src --include=*.tsx
```
