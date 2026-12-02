/**
 * JS mirror of the tokens in src/app/globals.css, for Framer Motion and other runtime code.
 * Keep the two files in sync. Components should prefer Tailwind utilities over these values.
 */

export const colors = {
  ivory: '#F8F4E6',
  white: '#FFFFFF',
  gold: '#D4AF37',
  'gold-deep': '#B8962E',
  'gold-soft': '#EADBB0',
  sand: '#F1E8D0',
  line: '#C9B27A',
  brown: '#5B3A1E',
  'brown-soft': '#7A5B41',
  ink: '#3E2713',
  espresso: '#3E2A17',
  night: '#1E140B',
  'placeholder-ink': '#6B4E35',
  sale: '#9E3B2F',
  success: '#4F6B3A',
  'success-bg': '#E3EBDA',
  handle: '#D9C48E',
  'sold-out': '#83725F',
} as const;

export type ColorToken = keyof typeof colors;

/**
 * Product colourways (swatch dots), not UI colours. Kept here so raw hex values stay in
 * the token files. Shopify will supply these per product later.
 */
export const productColours = {
  Ivory: '#F8F4E6',
  White: '#FFFFFF',
  Gold: '#D4AF37',
  Brown: '#5B3A1E',
  Maroon: '#7A2431',
  Green: '#4F6B3A',
  Blue: '#2F4A6D',
  Blush: '#E8C6B8',
  Black: '#1E1A17',
} as const;

export type ProductColour = keyof typeof productColours;

/** Background tones for the Instagram strip placeholders, cycled per tile. */
export const instagramTones = [
  '#D9C7A0',
  '#E6DCC8',
  '#CFBE98',
  '#EADBB0',
  '#D9C7A0',
  '#DCD3BC',
] as const;

/** Min-width breakpoints in px (match --breakpoint-* in globals.css). */
export const breakpoints = {
  sm: 480,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1440,
} as const;

export type Breakpoint = keyof typeof breakpoints;

/** Design widths for each device in the blueprint canvas. */
export const designWidths = {
  mobile: 390,
  tablet: 834,
  desktop: 1440,
} as const;

/** Durations in milliseconds (CSS). */
export const durationMs = {
  fast: 200,
  base: 300,
  slow: 600,
} as const;

/** Durations in seconds (Framer Motion). */
export const duration = {
  fast: durationMs.fast / 1000,
  base: durationMs.base / 1000,
  slow: durationMs.slow / 1000,
} as const;

/** cubic-bezier(0.22, 1, 0.36, 1) — matches --ease-luxe. */
export const easeLuxe = [0.22, 1, 0.36, 1] as const;

export const zIndex = {
  header: 40,
  tabbar: 45,
  overlay: 50,
  drawer: 60,
  toast: 70,
} as const;
