import type { HeroSlide } from '@/lib/types';

import { HeroCarousel } from './hero-carousel';

/**
 * Full-bleed hero slideshow. Server component; the client carousel only owns slide state,
 * autoplay and gestures. The transparent header overlays it (TRANSPARENT_HEADER_ROUTES).
 */
export function Hero({ slides }: { slides: HeroSlide[] }) {
  if (slides.length === 0) return null;
  return <HeroCarousel slides={slides} />;
}
