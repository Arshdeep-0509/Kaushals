import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/*
 * Teach tailwind-merge about the custom tokens. Without this it would read text-h1 as a
 * text colour and drop it when merged with text-brown, or treat shadow-drawer as a colour.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        ...['display', 'h1', 'h2', 'h3', 'eyebrow', 'label', 'body', 'small', 'price', 'wordmark'],
        // The px-named size scale (globals.css): text-13 is a font size, not a colour.
        ...[
          '9',
          '10',
          '11',
          '12',
          '13',
          '14',
          '15',
          '17',
          '19',
          '20',
          '22',
          '26',
          '28',
          '30',
          '32',
          '34',
          '36',
          '38',
          '42',
          '44',
          '104',
          '132',
          '160',
        ],
        ...['fluid-26-36', 'fluid-28-38', 'fluid-30-48', 'fluid-32-44', 'fluid-34-52'],
      ],
      font: ['display'],
      radius: ['input', 'pill', 'sheet'],
      shadow: ['drawer', 'drawer-left', 'bar', 'toast', 'menu'],
      animate: [
        'skeleton',
        'hero-text',
        'progress',
        'route-progress',
        'shake',
        'badge-pop',
        'heart-pop',
      ],
      ease: ['luxe'],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Whole percent saved, e.g. compare 5,000 → price 4,000 = 20. Null when not discounted. */
export function discountPercent(
  price: { amount: number },
  compareAtPrice: { amount: number } | null | undefined,
): number | null {
  if (!compareAtPrice || compareAtPrice.amount <= price.amount) return null;
  return Math.round(((compareAtPrice.amount - price.amount) / compareAtPrice.amount) * 100);
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/**
 * Formats rupees in the brand style: ₹ 1,234 · ₹ 1,23,456 · -₹ 500.
 * The space after the symbol is non-breaking so a price never wraps.
 */
export function formatINR(amount: number): string {
  return inrFormatter
    .formatToParts(amount)
    .map((part) => {
      if (part.type === 'currency') return `${part.value} `;
      if (part.type === 'literal' && part.value.trim() === '') return '';
      return part.value;
    })
    .join('');
}
