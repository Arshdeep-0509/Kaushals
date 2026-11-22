import type { HeroSlide } from '@/lib/types';

import { HeroCarousel } from './hero-carousel';

/**
 * Full-bleed hero slideshow. Server component; the client carousel only owns slide state,
 * autoplay and gestures. The page renders <TransparentHeader /> so the header overlays it.
 */
export function Hero({ slides }: { slides: HeroSlide[] }) {
  if (slides.length === 0) return null;
  return <HeroCarousel slides={slides} />;
}
