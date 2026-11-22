import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/*
 * Teach tailwind-merge about the custom tokens. Without this it would read text-h1 as a
 * text colour and drop it when merged with text-brown, or treat shadow-drawer as a colour.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['display', 'h1', 'h2', 'h3', 'eyebrow', 'label', 'body', 'small', 'price', 'wordmark'],
      font: ['display'],
      radius: ['input', 'pill', 'sheet'],
      shadow: ['drawer', 'drawer-left', 'bar', 'toast', 'menu'],
      animate: ['skeleton'],
      ease: ['luxe'],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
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
