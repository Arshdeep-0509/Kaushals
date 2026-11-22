import Link from 'next/link';

import { SectionHeading } from '@/components/common/section-heading';
import { ImageReveal } from '@/components/motion/image-reveal';
import { Stagger, StaggerItem } from '@/components/motion/stagger';
import { ROUTES } from '@/lib/constants';
import type { Collection, SectionCopy } from '@/lib/types';

type ShopByCategoryProps = {
  copy: SectionCopy;
  categories: Collection[];
};

/**
 * Mobile: swipeable 72% tiles with the name in an ivory box. Tablet/desktop: 3-column grid
 * with the name below (desktop adds "Shop now").
 */
export function ShopByCategory({ copy, categories }: ShopByCategoryProps) {
  return (
    <section aria-labelledby="home-categories" className="pt-12 pb-10 md:py-18 lg:py-24">
      <div className="container-site">
        <SectionHeading
          id="home-categories"
          eyebrow={copy.eyebrow}
          title={copy.title}
          titleItalic={copy.titleItalic}
          className="mb-6 md:mb-9 lg:mb-12"
        />
      </div>

      <div className="container-site max-md:px-0!">
        <Stagger
          as="ul"
          count={categories.length}
          className="scrollbar-none flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 lg:gap-6"
        >
          {categories.map((category) => {
            const image = category.image.url ? category.image : undefined;
            const label = `${category.title} tile · 3:4`;
            return (
              <StaggerItem
                key={category.handle}
                as="li"
                className="min-w-0 shrink-0 basis-[72%] snap-start md:basis-auto"
              >
                <Link
                  href={ROUTES.collection(category.handle)}
                  className="group flex flex-col items-center gap-3.5 text-brown lg:gap-4.5"
                >
                  <ImageReveal
                    ratio="3/4"
                    label={label}
                    decorative
                    className="w-full"
                    {...(image ? { image, sizes: '(min-width: 768px) 33vw, 72vw' } : {})}
                  >
                    {/* Mobile: name in an ivory box over the image. */}
                    <span className="absolute inset-x-0 bottom-5 z-[1] flex justify-center md:hidden">
                      <span className="bg-ivory px-7 py-2.5 font-display text-[22px] text-brown">
                        {category.title}
                      </span>
                    </span>
                  </ImageReveal>
                  <span className="hidden font-display text-2xl md:block lg:text-[28px]">
                    {category.title}
                  </span>
                  <span className="hidden border-b border-gold pb-1 text-xs font-medium tracking-[0.22em] uppercase lg:inline">
                    Shop now
                  </span>
                </Link>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
