import type { Metadata } from 'next';
import { breakpoints, colors, designWidths, type ColorToken } from '@/lib/design-tokens';
import { getCollection } from '@/lib/data';
import { formatINR } from '@/lib/utils';

import { Reveal } from '@/components/motion/reveal';

import { CommonShowcase } from './common-showcase';
import { MotionShowcase } from './motion-showcase';
import { Primitives } from './primitives';
import { buildMetadata } from '@/lib/seo';
import { ROUTES } from '@/lib/constants';

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'Styleguide',
    description: 'Design tokens and components.',
    path: ROUTES.styleguide,
    noindex: true,
  });
}

/* WCAG 2.1 relative luminance and contrast ratio. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(fg: ColorToken, bg: ColorToken): number {
  const a = luminance(colors[fg]);
  const b = luminance(colors[bg]);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function rating(ratio: number): string {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA large text / UI only';
  return 'decorative only';
}

type Swatch = { token: ColorToken; role: string; pair: [fg: ColorToken, bg: ColorToken] };

const swatches: Swatch[] = [
  { token: 'ivory', role: 'Page background', pair: ['brown', 'ivory'] },
  { token: 'white', role: 'Cards, drawers', pair: ['brown', 'white'] },
  { token: 'gold', role: 'Accents only — never body text', pair: ['gold', 'ivory'] },
  { token: 'gold-deep', role: 'Icons on ivory', pair: ['gold-deep', 'ivory'] },
  { token: 'gold-soft', role: 'Hairlines, image placeholders', pair: ['brown', 'gold-soft'] },
  { token: 'sand', role: 'Soft panels', pair: ['brown', 'sand'] },
  { token: 'line', role: 'Borders', pair: ['line', 'ivory'] },
  { token: 'brown', role: 'Text, primary buttons, footer', pair: ['ivory', 'brown'] },
  { token: 'brown-soft', role: 'Secondary text, eyebrows', pair: ['brown-soft', 'ivory'] },
  { token: 'ink', role: 'Hover', pair: ['ivory', 'ink'] },
  { token: 'espresso', role: 'Hero placeholder', pair: ['ivory', 'espresso'] },
  { token: 'night', role: 'Zoom overlay', pair: ['white', 'night'] },
  {
    token: 'placeholder-ink',
    role: 'Image placeholder labels',
    pair: ['placeholder-ink', 'gold-soft'],
  },
  { token: 'sale', role: 'Sale price, errors', pair: ['sale', 'ivory'] },
  { token: 'success', role: 'Success text', pair: ['success', 'success-bg'] },
  { token: 'success-bg', role: 'Success background', pair: ['success', 'success-bg'] },
  { token: 'handle', role: 'Bottom-sheet drag handle', pair: ['handle', 'white'] },
];

const typeSpecimens = [
  { name: 'text-display', className: 'text-display', sample: 'Grace, woven in gold' },
  { name: 'text-h1', className: 'text-h1', sample: 'Grace, woven in gold' },
  { name: 'text-h2', className: 'text-h2', sample: 'Shop by Category' },
  { name: 'text-h3', className: 'text-h3', sample: 'Shop by Category' },
  { name: 'text-eyebrow', className: 'text-eyebrow', sample: 'New collection · [Season]' },
  { name: 'text-label', className: 'text-label', sample: 'Shop by Category' },
  {
    name: 'text-body',
    className: 'text-body',
    sample:
      'Hand-finished kurtis, lehengas and sarees, cut for the way you move today. Grace, woven in gold.',
  },
  {
    name: 'text-small',
    className: 'text-small',
    sample: 'Free shipping across India on orders above ₹ 2,999.',
  },
  { name: 'text-price', className: 'text-price', sample: formatINR(12499) },
  { name: 'text-wordmark', className: 'text-wordmark', sample: "Kaushal's" },
] as const;

const spacing = [
  { px: 4, className: 'w-1' },
  { px: 8, className: 'w-2' },
  { px: 12, className: 'w-3' },
  { px: 16, className: 'w-4' },
  { px: 24, className: 'w-6' },
  { px: 32, className: 'w-8' },
  { px: 48, className: 'w-12' },
  { px: 64, className: 'w-16' },
  { px: 96, className: 'w-24' },
] as const;

const devices = [
  { name: 'Mobile', range: `< ${breakpoints.md}px`, width: designWidths.mobile, prefix: '(base)' },
  {
    name: 'Tablet',
    range: `${breakpoints.md}–${breakpoints.lg - 1}px`,
    width: designWidths.tablet,
    prefix: 'md:',
  },
  { name: 'Desktop', range: `≥ ${breakpoints.lg}px`, width: designWidths.desktop, prefix: 'lg:' },
] as const;

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <Reveal as="header" className="mb-8 md:mb-12">
      <p className="text-eyebrow">{eyebrow}</p>
      <h2 className="mt-3 text-h2">{title}</h2>
    </Reveal>
  );
}

const FEATURED_HANDLES = [
  'kurti-ivory-chanderi-01', // New
  'kurti-maroon-silk-02', // Sale
  'kurti-brown-handloom-06', // Sold out
];

export default async function StyleguidePage() {
  const all = await getCollection('all', undefined, { first: 48 });
  const products = all?.products ?? [];
  const featured = FEATURED_HANDLES.flatMap((handle) => {
    const product = products.find((p) => p.handle === handle);
    return product ? [product] : [];
  });

  return (
    <div className="bg-ivory text-brown">
      <div className="container-site section-y">
        <header className="border-b border-gold-soft pb-10 md:pb-14">
          <p className="text-wordmark">Kaushal&apos;s</p>
          <h1 className="mt-6 text-display">Design system</h1>
          <p className="mt-4 max-w-xl text-body text-brown-soft">
            Tokens from src/app/globals.css, mirrored in src/lib/design-tokens.ts. Resize to 390,
            834 and 1440 to see the type scale change.
          </p>
          <p className="mt-6 text-label">
            Current breakpoint: <span className="text-brown-soft md:hidden">Mobile</span>
            <span className="hidden text-brown-soft md:inline lg:hidden">Tablet (md)</span>
            <span className="hidden text-brown-soft lg:inline">Desktop (lg)</span>
          </p>
        </header>

        <section className="border-b border-gold-soft section-y" aria-labelledby="colours">
          <SectionHeading eyebrow="01 · Colour" title="Palette" />
          <ul
            id="colours"
            className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6 lg:grid-cols-4 xl:grid-cols-8"
          >
            {swatches.map(({ token, role, pair }) => {
              const ratio = contrast(pair[0], pair[1]);
              return (
                <li key={token}>
                  <div
                    className="flex aspect-square items-end border border-line/60 p-3"
                    style={{ backgroundColor: `var(--color-${pair[1]})` }}
                  >
                    <div
                      className="size-full"
                      style={{ backgroundColor: `var(--color-${token})` }}
                      aria-hidden
                    />
                  </div>
                  <p className="mt-3 text-label">{token}</p>
                  <p className="text-small text-brown-soft">{colors[token]}</p>
                  <p className="mt-1 text-small">{role}</p>
                  <p className="mt-1 text-small text-brown-soft">
                    {pair[0]} on {pair[1]} {ratio.toFixed(1)}:1 · {rating(ratio)}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="border-b border-gold-soft section-y" aria-labelledby="type">
          <SectionHeading eyebrow="02 · Typography" title="Type scale" />
          <p className="-mt-4 mb-8 text-small text-brown-soft" id="type">
            Playfair Display for headings and display (italic). Jost for body, UI and labels.
          </p>
          <dl className="divide-y divide-gold-soft">
            {typeSpecimens.map(({ name, className, sample }) => (
              <div key={name} className="grid gap-2 py-6 md:grid-cols-[12rem_1fr] md:gap-8">
                <dt className="text-small text-brown-soft">{name}</dt>
                <dd className={className}>{sample}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="border-b border-gold-soft section-y" aria-labelledby="ornament">
          <SectionHeading eyebrow="03 · Ornament" title="Gold divider" />
          <div id="ornament" className="flex items-center justify-center gap-3" role="presentation">
            <span className="h-px w-16 bg-gold" />
            <span className="size-1.5 rotate-45 bg-gold" />
            <span className="h-px w-16 bg-gold" />
          </div>
        </section>

        <section className="border-b border-gold-soft section-y" aria-labelledby="layout">
          <SectionHeading eyebrow="04 · Layout" title="Spacing and breakpoints" />
          <h3 id="layout" className="text-h3">
            Brand rhythm
          </h3>
          <ul className="mt-6 flex flex-wrap items-end gap-6">
            {spacing.map(({ px, className }) => (
              <li key={px} className="flex flex-col items-start gap-2">
                <span className={`block h-6 bg-gold-deep ${className}`} aria-hidden />
                <span className="text-small text-brown-soft">
                  {px}px · {className}
                </span>
              </li>
            ))}
          </ul>

          <h3 className="mt-12 text-h3">Breakpoints</h3>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {devices.map(({ name, range, width, prefix }) => (
              <li key={name} className="border border-line/60 bg-white p-6">
                <p className="text-label">{name}</p>
                <p className="mt-2 text-body">{range}</p>
                <p className="mt-1 text-small text-brown-soft">
                  Design width {width}px · prefix {prefix}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section
          id="primitives"
          className="border-b border-gold-soft section-y"
          aria-labelledby="primitives-title"
        >
          <Reveal as="header" className="mb-8 md:mb-12">
            <p className="text-eyebrow">05 · Components</p>
            <h2 id="primitives-title" className="mt-3 text-h2">
              Primitives
            </h2>
          </Reveal>
          <Primitives />
        </section>

        <section
          id="common"
          className="border-b border-gold-soft section-y"
          aria-labelledby="common-title"
        >
          <Reveal as="header" className="mb-8 md:mb-12">
            <p className="text-eyebrow">06 · Components</p>
            <h2 id="common-title" className="mt-3 text-h2">
              Common components
            </h2>
          </Reveal>
          <CommonShowcase products={products} featured={featured} />
        </section>

        <section id="motion" className="section-y" aria-labelledby="motion-title">
          <Reveal as="header" className="mb-8 md:mb-12">
            <p className="text-eyebrow">07 · Motion</p>
            <h2 id="motion-title" className="mt-3 text-h2">
              Motion
            </h2>
            <p className="mt-4 max-w-xl text-body text-brown-soft">
              Calm and editorial: opacity and small translates, ease-luxe, never a spring. See
              docs/MOTION.md.
            </p>
          </Reveal>
          <MotionShowcase />
        </section>
      </div>
    </div>
  );
}
