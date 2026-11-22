'use client';

import * as React from 'react';
import { ArrowLeft, ArrowRight, Play } from 'lucide-react';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { SocialIcon } from '@/components/layout/social-icon';
import { Stagger, StaggerItem } from '@/components/motion/stagger';
import { INSTAGRAM_CONFIGURED, INSTAGRAM_URL } from '@/lib/constants';
import { instagramTones } from '@/lib/design-tokens';
import type { InstagramPost } from '@/lib/types';
import { cn } from '@/lib/utils';

const external = (href: string) =>
  href !== '#' ? { target: '_blank', rel: 'noopener noreferrer' } : {};

function InstagramTile({ post, index }: { post: InstagramPost; index: number }) {
  const isReel = post.kind === 'reel';
  const name = isReel ? 'Reel' : 'Post';

  return (
    <div className="relative">
      <a
        href={post.href}
        {...external(post.href)}
        aria-label={`${name} on Instagram`}
        className="group relative block overflow-hidden"
      >
        {post.image.url ? (
          <ImagePlaceholder
            ratio="9/16"
            decorative
            image={post.image}
            sizes="(min-width: 1024px) 300px, (min-width: 768px) 31vw, 62vw"
          />
        ) : (
          <ImagePlaceholder
            ratio="9/16"
            decorative
            label=""
            background={instagramTones[index % instagramTones.length]}
            className="[&_svg]:hidden"
          />
        )}

        {isReel ? (
          <span
            aria-hidden
            className="absolute top-1/2 left-1/2 grid size-14 -translate-1/2 place-items-center rounded-full border border-ivory/60 bg-ink/72 md:size-15 lg:size-16"
          >
            <Play className="ml-0.5 size-5 fill-ivory text-ivory" strokeWidth={1.4} />
          </span>
        ) : null}
      </a>

      {/*
       * Placeholder caption sits outside the link (WCAG 2.5.3 label-in-name: the link's
       * accessible name is "Reel/Post on Instagram" and it contains no other visible text).
       */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center lg:bottom-5"
      >
        <span className="bg-ivory/85 px-2 py-1 text-[10.5px] tracking-[0.16em] text-placeholder-ink uppercase lg:px-2.5 lg:text-[11px] lg:tracking-[0.18em]">
          {name} · 9:16
        </span>
      </span>
    </div>
  );
}

/**
 * Horizontal 9:16 strip. Touch: native swipe with snap. Desktop: square prev/next buttons
 * that scroll by one tile. Mobile: a full-width "Follow on Instagram" button instead.
 */
export function InstagramStrip({ posts, label }: { posts: InstagramPost[]; label: string }) {
  const trackRef = React.useRef<HTMLUListElement>(null);
  const [edges, setEdges] = React.useState({ start: true, end: false });

  const updateEdges = React.useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const start = el.scrollLeft <= 2;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  React.useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateEdges]);

  const scrollByTile = (direction: 1 | -1) => {
    const el = trackRef.current;
    const tile = el?.querySelector('li');
    if (!el || !tile) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({
      left: direction * (tile.getBoundingClientRect().width + gap),
      behavior: reduce ? 'auto' : 'smooth',
    });
  };

  const square =
    'grid size-12 cursor-pointer place-items-center border border-brown transition-colors duration-(--duration-fast) disabled:cursor-default disabled:opacity-30';

  return (
    <>
      <Stagger count={posts.length}>
        <ul
          ref={trackRef}
          aria-label={label}
          tabIndex={0}
          onScroll={updateEdges}
          className={cn(
            'scrollbar-none flex snap-x snap-mandatory gap-2.5 overflow-x-auto overscroll-x-contain md:gap-3',
            'scroll-px-5 px-5 md:scroll-px-8 md:px-8',
            'lg:scroll-px-[clamp(16px,5vw,80px)] lg:px-[clamp(16px,5vw,80px)]',
          )}
        >
          {posts.map((post, index) => (
            <StaggerItem
              key={post.id}
              as="li"
              className="min-w-0 shrink-0 grow-0 basis-[62%] snap-start md:basis-[31%] lg:basis-[300px]"
            >
              <InstagramTile post={post} index={index} />
            </StaggerItem>
          ))}
        </ul>
      </Stagger>

      {/* Desktop: square arrows centred under the strip */}
      <div className="mt-7 hidden justify-center gap-3 lg:flex">
        <button
          type="button"
          aria-label="Previous posts"
          onClick={() => scrollByTile(-1)}
          disabled={edges.start}
          className={cn(
            square,
            'bg-transparent text-brown hover:bg-sand disabled:hover:bg-transparent',
          )}
        >
          <ArrowLeft className="size-[18px]" strokeWidth={1.4} aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Next posts"
          onClick={() => scrollByTile(1)}
          disabled={edges.end}
          className={cn(square, 'bg-brown text-ivory hover:bg-ink disabled:hover:bg-brown')}
        >
          <ArrowRight className="size-[18px]" strokeWidth={1.4} aria-hidden />
        </button>
      </div>

      {/* Mobile: follow button instead of arrows */}
      <div className="px-5 pt-5 md:hidden">
        <a
          href={INSTAGRAM_URL}
          {...external(INSTAGRAM_URL)}
          aria-disabled={INSTAGRAM_CONFIGURED ? undefined : true}
          className="flex h-[50px] items-center justify-center gap-2.5 border border-brown text-label text-brown transition-colors duration-(--duration-fast) hover:bg-brown hover:text-ivory"
        >
          <SocialIcon network="instagram" className="size-5" />
          Follow on Instagram
        </a>
      </div>
    </>
  );
}
