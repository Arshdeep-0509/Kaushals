/**
 * Classes for sanitised page HTML (the only tags it can hold: p, lists, h2, h3, strong, em,
 * a, br). h2s carry ids for "On this page", so they clear the sticky header when jumped to.
 */
export const richText = [
  'flex flex-col gap-3.5 text-brown',
  '[&_h2]:mt-6 [&_h2]:scroll-mt-21 [&_h2]:font-display [&_h2]:text-[22px] [&_h2]:leading-tight md:[&_h2]:mt-8 [&_h2:first-child]:mt-0! md:[&_h2]:scroll-mt-27 md:[&_h2]:text-[26px]',
  '[&_h3]:mt-2 [&_h3]:font-display [&_h3]:text-lg md:[&_h3]:text-xl',
  '[&_ol]:list-decimal [&_ul]:list-disc [&_li]:mb-1.5 [&_li]:ml-5 [&_li]:pl-1 [&_ol>li]:marker:text-brown-soft [&_ul>li]:marker:text-gold-deep',
  '[&_strong]:font-medium',
  '[&_a]:underline [&_a]:decoration-gold [&_a]:underline-offset-4 [&_a:hover]:text-ink',
].join(' ');
