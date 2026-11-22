import { ImagePlaceholder } from '@/components/common';
import { getHomeContent } from '@/lib/data';

export default async function HomePage() {
  const home = await getHomeContent();
  const slide = home.hero[0];

  return (
    <>
      {/* Temporary hero so the transparent header has something to sit on (Prompt 8 replaces it). */}
      {slide ? (
        <>
          <ImagePlaceholder
            ratio="4/5"
            tone="dark"
            label={slide.media.mobile.label}
            className="md:hidden"
          />
          <ImagePlaceholder
            ratio="16/9"
            tone="dark"
            label={slide.media.desktop.label}
            className="hidden max-h-[90dvh] w-full md:block"
          />
        </>
      ) : null}
      <div className="container-site section-y">
        <h1 className="text-h1">Home</h1>
        <p className="mt-4 text-body text-brown-soft">
          {home.hero.length} hero slides · {home.categories.length} categories ·{' '}
          {home.newArrivals.length} new arrivals · {home.bestsellers.length} bestsellers ·{' '}
          {home.instagram.length} Instagram posts
        </p>
      </div>
    </>
  );
}
