import { Jost, Playfair_Display } from 'next/font/google';

/* Only the weights in use: Playfair 400 (normal + italic), Jost 400 and 500. */
export const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
  display: 'swap',
});

export const jost = Jost({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jost',
  display: 'swap',
});
