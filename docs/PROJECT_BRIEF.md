# Kaushal's — Project Brief

## Brand

- Kaushal's — indo-western womenswear.
- Categories: Kurti, Lehenga, Saree.
- Currency: INR, formatted as `₹ 1,234`.
- Market: India first.

## Look

- Clean, editorial, luxury.
- Ivory grounds, gold accents, deep-brown type.
- Sharp corners (0 radius) on buttons and images.
- Generous whitespace.

## Colours

| Token            | Hex       | Use                                     |
| ---------------- | --------- | --------------------------------------- |
| ivory            | `#F8F4E6` | Page background                         |
| white            | `#FFFFFF` | Cards, drawers                          |
| gold             | `#D4AF37` | Accents only — never body text on ivory |
| brown            | `#5B3A1E` | Text, primary buttons, footer           |
| brown-soft       | `#7A5B41` | Secondary text (derived)                |
| gold-soft        | `#EADBB0` | Hairlines, image placeholders (derived) |
| gold-deep        | `#B8962E` | Icons on ivory (derived)                |
| sale             | `#9E3B2F` | Sale (derived)                          |
| success          | `#4F6B3A` | Success (derived)                       |
| ink-dark         | `#3E2713` | Hover (derived)                         |
| placeholder-text | `#6B4E35` | Placeholder text (derived)              |
| border           | `#C9B27A` | Borders (derived)                       |

## Fonts

- Playfair Display — headings; italic for hero/display.
- Jost — body, UI, uppercase spaced labels.

## Breakpoints

| Name    | Range    | Design width                  |
| ------- | -------- | ----------------------------- |
| mobile  | < 768    | 390                           |
| tablet  | 768–1023 | 834                           |
| desktop | >= 1024  | 1440 (max content width 1440) |

## Blueprint

- Blueprint canvas (source of truth for layout): https://claude.ai/artifact/PWYqpdj8WWFZ5rTEPg7Ck2 — pages Desktop / Tablet / Mobile.

## Images

- Every image slot renders `<ImagePlaceholder>` with a fixed aspect ratio and a label until real photos exist.
- Product images are 3:4.

## Content

- Instagram handle placeholder text: `[instaid]`.

## Rules

- Touch targets >= 44px.
- Inputs use a 16px font on mobile.
- WCAG 2.1 AA.
- Respect `prefers-reduced-motion`.
- No emoji in UI.
- Icons are lucide-react at `strokeWidth={1.4}`.
