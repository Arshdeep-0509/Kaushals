import { Ornament } from '@/components/common/ornament';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from '@/lib/constants';
import type { InstagramPost, SectionCopy } from '@/lib/types';

import { InstagramStrip } from './instagram-strip';

type ThroughOurLensProps = {
  copy: SectionCopy;
  /** From an Instagram feed or a Shopify metaobject later; same InstagramPost shape. */
  posts: InstagramPost[];
};

/** Instagram strip: heading with the handle, then 6 tall 9:16 tiles. */
export function ThroughOurLens({ copy, posts }: ThroughOurLensProps) {
  if (posts.length === 0) return null;

  return (
    <section aria-labelledby="home-lens" className="py-12 md:py-16 lg:py-24">
      <header className="container-site mb-6 flex flex-col items-center gap-2 text-center md:mb-8 md:gap-2.5 lg:mb-12 lg:gap-3">
        <h2 id="home-lens" className="text-h2 text-brown">
          {copy.title}
        </h2>
        <p className="text-sm text-brown-soft md:text-[15px]">
          {copy.body ?? 'Follow us on'}{' '}
          <a
            href={INSTAGRAM_URL}
            {...(INSTAGRAM_URL !== '#' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="font-medium text-brown underline-offset-4 hover:underline"
          >
            {INSTAGRAM_HANDLE}
          </a>
        </p>
        <Ornament className="pt-1 md:hidden lg:flex" />
      </header>

      <InstagramStrip posts={posts} label={`${copy.title}: Instagram posts`} />
    </section>
  );
}
