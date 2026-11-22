import Link from 'next/link';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { Ornament } from '@/components/common/ornament';
import { Stagger, StaggerItem } from '@/components/motion/stagger';
import type { Occasion, SectionCopy } from '@/lib/types';

/** Fills the responsive frame (the frame sets the ratio); zooms 1.03 on hover over 600ms. */
const tileImage =
  'absolute inset-0 size-full transition-[scale] duration-(--duration-slow) ease-luxe motion-safe:group-hover:scale-[1.03] [&>[aria-hidden]]:pb-12';

type ShopByOccasionProps = {
  copy: SectionCopy;
  occasions: Occasion[];
};

/**
 * White band of occasion tiles with the name in an ivory box.
 * Mobile 2×2 (4:5) · tablet 4 columns (3:4) · desktop 4 columns (4:5) with hover zoom.
 */
export function ShopByOccasion({ copy, occasions }: ShopByOccasionProps) {
  return (
    <section aria-labelledby="home-occasions" className="bg-white">
      <div className="container-site py-11 md:py-16 lg:py-24">
        <header className="mb-5 flex flex-col items-center gap-3.5 text-center md:mb-7 lg:mb-12">
          {copy.eyebrow ? <p className="hidden text-eyebrow lg:block">{copy.eyebrow}</p> : null}
          <h2 id="home-occasions" className="text-h2 text-brown">
            {copy.title}
          </h2>
          <Ornament className="hidden lg:flex" />
        </header>

        <Stagger
          as="ul"
          count={occasions.length}
          className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3 lg:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] lg:gap-6"
        >
          {occasions.map((occasion) => (
            <StaggerItem key={occasion.href} as="li">
              <Link
                href={occasion.href}
                className="group relative block aspect-[4/5] overflow-hidden md:aspect-[3/4] lg:aspect-[4/5]"
              >
                {/* Fills the responsive frame; the frame, not the placeholder, sets the ratio. */}
                {occasion.image.url ? (
                  <ImagePlaceholder
                    ratio="4/5"
                    decorative
                    image={occasion.image}
                    sizes="(min-width: 768px) 25vw, 50vw"
                    className={tileImage}
                  />
                ) : (
                  <ImagePlaceholder
                    ratio="4/5"
                    decorative
                    label={occasion.image.label}
                    className={tileImage}
                  />
                )}
                <span className="absolute inset-x-0 bottom-3.5 flex justify-center md:bottom-4 lg:bottom-7">
                  <span className="bg-ivory px-4 py-2 font-display text-[17px] text-brown lg:px-[26px] lg:py-2.5 lg:text-[22px]">
                    {occasion.label}
                  </span>
                </span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
