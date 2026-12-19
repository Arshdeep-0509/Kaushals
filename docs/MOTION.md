# Kaushal's — Motion

Read with [PROJECT_BRIEF.md](PROJECT_BRIEF.md). Code lives in `src/components/motion/` and uses the
`motion` package (`import { motion } from 'motion/react'`). Demo: `/styleguide#motion`.

## Principles

1. **Calm and editorial.** Opacity plus a small translate (6–32px) or a slight scale (1.03–1.06).
2. **Long ease-out, never bounce.** One curve everywhere: `EASE = [0.22, 1, 0.36, 1]`
   (`--ease-luxe` in CSS). No springs, no overshoot.
3. **Transform and opacity only.** Never animate width, height, top/left, margin or padding
   (exception: the accordion's height, which is a user-driven disclosure, not a page reveal).
   Reveals reserve their space before they animate, so there is no layout shift.
4. **Once.** Scroll reveals play the first time content enters the viewport, never again.
5. **Reduced motion wins.** See the rule at the bottom.

## Durations and easing

| Token           | Seconds    | CSS               | Use                                                          |
| --------------- | ---------- | ----------------- | ------------------------------------------------------------ |
| `DURATION.fast` | 0.2        | `--duration-fast` | Buttons, overlays, mega panel, icon opacity                  |
| `DURATION.base` | 0.3        | `--duration-base` | Sheets, accordion, header, link underline, card second image |
| `DURATION.slow` | 0.6        | `--duration-slow` | Scroll reveals, card image zoom                              |
| `DURATION.hero` | 1.2        | —                 | Hero crossfade                                               |
| page transition | 0.4        | —                 | `app/template.tsx`                                           |
| Ken Burns       | 7 (linear) | —                 | Active hero slide                                            |

## Presets (`presets.ts`)

All variants use the state names `hidden` → `show`.

| Preset                                         | From → to                            | Duration  | Used by                                     |
| ---------------------------------------------- | ------------------------------------ | --------- | ------------------------------------------- |
| `fadeUp`                                       | opacity 0, y 24 → 1, 0               | 0.6s      | `<Reveal>` default, `<StaggerItem>` default |
| `fadeIn`                                       | opacity 0 → 1                        | 0.6s      | Text over imagery                           |
| `revealImage`                                  | opacity 0, scale 1.04 → 1, 1         | 1.0s      | `<ImageReveal>` (frame clips the zoom)      |
| `staggerContainer(interval = 0.08, delay = 0)` | children start `interval` apart      | —         | `<Stagger>`                                 |
| `slideInRight` / `slideInLeft`                 | x ±100% → 0                          | 0.3s      | JS-driven drawers                           |
| `slideUp`                                      | y 100% → 0                           | 0.3s      | JS-driven bottom sheets                     |
| `heroText` + `heroTextItem`                    | stagger 0.12; opacity 0, y 32 → 1, 0 | 0.6s each | Reference for hero copy (CSS twin below)    |
| `dropDown`                                     | opacity 0, y −8 → 1, 0               | 0.2s      | Mega menu panel                             |
| `menuItem`                                     | opacity 0, y 6 → 1, 0                | 0.3s      | Mega menu columns, mobile menu rows         |
| `page`                                         | opacity 0, y 8 → 1, 0                | 0.4s      | Page transition                             |

`cappedStagger(interval, count)` limits a stagger so the last item starts within **0.6s**
(`MAX_STAGGER_SPAN`), whatever the number of items.

## Components

| Component                                                                              | What it does                                                                                                                                                    |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<Reveal as variant delay once=true amount=0.2>`                                       | Animates in when ~20% is visible (`viewport.margin: 0px 0px -10% 0px`).                                                                                         |
| `<Stagger interval delay trigger="inView" \| "mount" count>` + `<StaggerItem variant>` | Sequenced reveal. Items may be nested anywhere below the parent. Use `trigger="mount"` inside menus and panels, `count` when the items are not direct children. |
| `<ImageReveal ratio label image sizes tone>`                                           | ImagePlaceholder / next/image settling from scale 1.04 inside a fixed-ratio, clipped frame.                                                                     |
| `<Crossfade activeKey kenBurns>`                                                       | Hero slideshow: incoming slide fades in over the outgoing one (1.2s); active slide drifts 1 → 1.06 over 7s.                                                     |
| `useReducedMotionSafe()`                                                               | Returns the preset set (normal or reduced) plus `reduced`.                                                                                                      |
| `<MotionPreference reduced>`                                                           | Forces reduced motion on/off for a subtree (styleguide toggle). `null` follows the OS.                                                                          |

These are the only client boundaries for motion. Section components stay server components and
wrap their content: `<Reveal><SectionHeading … /></Reveal>`.

### Hero text: CSS twin of `heroText`

The hero copy animates with the `animate-hero-text` keyframes (globals.css) plus 0 / 120 / 240 /
360ms delays, keyed on the slide so it replays on every change. It is CSS, not Motion, so the
title is visible before JavaScript loads and remains the LCP element. The keyframes start at
opacity 0.01 because Chrome ignores fully transparent elements for LCP. Under reduced motion the
hero text uses `motion-reduce:animate-none`, so there is no first-frame offset at all.

## Page transitions

- `src/app/template.tsx` fades each new page in (opacity 0 → 1, y 8 → 0, 0.4s) after client
  navigation. The very first load is not animated, so server HTML shows immediately. No exit
  animation (not reliable in the App Router).
- Back / forward navigations skip that fade: the router restores the scroll position, and an
  8px slide from there would read as a jump.
- **Card → product morph.** `components/motion/shared-image.tsx` wraps the card's primary
  image and the gallery's first image in React `<ViewTransition name="product-image-{handle}"
share="morph" default="none">`; the image moves and scales into the gallery (0.4s
  ease-luxe, `::view-transition-group(.morph)`). A card names itself only while it is being
  opened, so a product shown twice on a page never duplicates the name. It plays when the
  product page renders in the navigation's commit (prefetched); otherwise, and where the View
  Transitions API is missing, the page just fades in. Off with reduced motion.
- `globals.css` enables `@view-transition { navigation: auto }` with a 300ms ease-luxe root
  cross-fade, inside `@media (prefers-reduced-motion: no-preference)`. This applies to
  cross-document navigations (full page loads); client-side navigations use the template fade.

## Micro-interactions (Tailwind)

| Element                      | Classes / behaviour                                                                                                                                               |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nav, mega menu, footer links | `link-underline`: 1px gold line grows from the left (background-size 0% → 100%, 300ms ease-luxe). Also shown for `aria-current="page"`.                           |
| Buttons                      | `transition-[color,background-color,border-color,scale] duration-(--duration-fast)`; pressed `motion-safe:active:scale-[0.98]`; no hover transform.               |
| Product card                 | Second image `opacity` 300ms; images `motion-safe:group-hover/card:scale-[1.03]` over 600ms. Tailwind v4 `hover` variants only apply on `(hover: hover)` devices. |
| Header icon buttons          | Icon `opacity-70` → `100` on hover/focus (badge stays solid).                                                                                                     |
| Header                       | `transition-[translate,background-color,color,border-color]` 300ms ease-luxe for solid/transparent and hide/show on scroll.                                       |
| Sheets / drawers / dialogs   | CSS slide (tw-animate `slide-in-from-*`) 300ms ease-luxe, equivalent to the slide presets; overlay fades 200ms.                                                   |
| Accordion                    | Height 300ms ease-luxe; the plus's vertical stroke scales to 0 to become a minus.                                                                                 |
| Toasts                       | Sonner's default slide, 4000ms.                                                                                                                                   |
| Skeleton                     | `animate-skeleton` 1.6s ease-in-out infinite; `motion-reduce:animate-none`.                                                                                       |
| Product rail                 | Native scroll-snap; desktop arrows fade in on hover/focus of the rail.                                                                                            |

## Reduced-motion rule

When `prefers-reduced-motion: reduce` is set (or `<MotionPreference reduced>` forces it):

- Every motion preset drops its x/y/scale offset and runs in **0.01s**: only instant opacity
  changes. Staggers start all items together. The Ken Burns drift is off.
- `globals.css` sets every CSS animation and transition to 0.01ms (sheets, accordion, header,
  skeleton) and turns off the view-transition cross-fade.
- Hover and press transforms use `motion-safe:` so nothing scales.
- Never add an animation without checking it in this mode (DevTools → Rendering → Emulate CSS
  `prefers-reduced-motion: reduce`, or the toggle on `/styleguide#motion`).
