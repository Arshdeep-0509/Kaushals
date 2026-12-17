import Link from 'next/link';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { Ornament } from '@/components/common/ornament';
import { Reveal } from '@/components/motion/reveal';
import { Button } from '@/components/ui/button';
import type { Block, BlockOf } from '@/lib/pages/types';
import type { Image } from '@/lib/types';
import { cn } from '@/lib/utils';

import { anchorOffset } from './page-parts';
import { richText } from './rich-text';

/* One component per content block that renders on its own (see lib/pages/types.ts). FAQ
 * groups and size tables are gathered by their templates instead. */

const h2 = 'font-display text-[26px] leading-tight text-brown md:text-[32px] lg:text-4xl';

/** Alternating rows: image and text side by side from lg, stacked below. */
function ImageText({ block }: { block: BlockOf<'imageText'> }) {
  return (
    <Reveal className="container-site grid gap-6 md:gap-8 lg:max-w-[1200px] lg:grid-cols-2 lg:items-center lg:gap-18">
      <ImagePlaceholder
        ratio="4/5"
        image={block.image}
        label={block.image.label}
        sizes="(min-width: 1024px) 560px, 100vw"
        className={cn('md:mx-auto md:w-full md:max-w-[560px]', block.reverse && 'lg:order-2')}
      />
      <div className="flex flex-col gap-3.5 md:mx-auto md:max-w-[560px] md:gap-4 lg:mx-0 lg:max-w-[460px]">
        <h2 className={h2}>{block.title}</h2>
        <p className="text-body text-brown">{block.text}</p>
      </div>
    </Reveal>
  );
}

function Quote({ block }: { block: BlockOf<'quote'> }) {
  return (
    <Reveal className="border-y border-gold-soft bg-white">
      <figure className="mx-auto flex max-w-[820px] flex-col items-center gap-5 px-5 py-12 text-center text-brown md:gap-6 md:px-8 md:py-16 lg:py-20">
        <Ornament />
        <blockquote className="font-display text-[28px] leading-[1.35] italic lg:text-4xl lg:leading-[1.35]">
          {block.text}
        </blockquote>
        <figcaption className="text-sm text-brown-soft">{block.cite}</figcaption>
      </figure>
    </Reveal>
  );
}

function Stats({ block }: { block: BlockOf<'stats'> }) {
  return (
    <Reveal className="container-site lg:max-w-[1200px]">
      <dl
        className={cn(
          'grid grid-cols-2 gap-x-4 gap-y-8 text-center text-brown',
          block.items.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-4',
        )}
      >
        {block.items.map((item) => (
          <div key={item.label} className="flex flex-col-reverse gap-1.5">
            <dt className="text-[13px] text-brown-soft md:text-sm">{item.label}</dt>
            <dd className="font-display text-4xl md:text-[44px]">{item.value}</dd>
          </div>
        ))}
      </dl>
    </Reveal>
  );
}

function Callout({ block }: { block: BlockOf<'callout'> }) {
  return (
    <Reveal className="container-site flex flex-col items-center gap-4 text-center text-brown">
      <h2 className={h2}>{block.title}</h2>
      <p className="max-w-[480px] text-body">{block.text}</p>
      <Button asChild className="mt-1 h-[52px] px-9">
        <Link href={block.cta.href}>{block.cta.label}</Link>
      </Button>
    </Reveal>
  );
}

function Steps({ block }: { block: BlockOf<'steps'> }) {
  return (
    <section
      aria-labelledby="steps-title"
      className="grid gap-6 text-brown md:grid-cols-[220px_1fr] md:gap-8"
    >
      <ImagePlaceholder
        ratio="3/4"
        image={block.image}
        label={block.image.label}
        sizes="(min-width: 768px) 220px, 60vw"
        className="w-[60%] max-w-[220px] md:w-full"
      />
      <div>
        <h2 id="steps-title" className="font-display text-[22px] leading-tight md:text-[26px]">
          {block.title}
        </h2>
        <ol className="mt-4 flex flex-col gap-4">
          {block.items.map((item, index) => (
            <li key={item.title} className="flex gap-3.5">
              <span
                aria-hidden
                className="grid size-8 shrink-0 place-items-center rounded-full border border-line font-display text-[15px]"
              >
                {index + 1}
              </span>
              <div>
                <h3 className="text-[15px] font-medium">{item.title}</h3>
                <p className="text-[15px] leading-[1.7]">{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Wide editorial image under the hero, cropped for each breakpoint. */
export function ImageBand({ image }: { image: Image }) {
  const crops = [
    ['390/420', '390×420', 'md:hidden'],
    ['834/480', '834×480', 'hidden md:block lg:hidden'],
    ['1440/560', '1440×560', 'hidden lg:block'],
  ] as const;
  return (
    <div className="mx-auto max-w-[1440px]">
      {crops.map(([ratio, size, className]) => (
        <ImagePlaceholder
          key={ratio}
          ratio={ratio}
          image={image}
          label={`${image.label ?? ''} · ${size}`}
          sizes="100vw"
          className={className}
        />
      ))}
    </div>
  );
}

export function PageBlock({ block }: { block: Block & { id?: string } }) {
  switch (block.type) {
    case 'richtext':
      // Sanitised in lib/pages/content.
      return (
        <div
          className={cn('text-body', richText)}
          dangerouslySetInnerHTML={{ __html: block.html }}
        />
      );
    case 'heading': {
      const Heading = block.level === 2 ? 'h2' : 'h3';
      return (
        <Heading
          id={block.id}
          className={cn(
            'font-display leading-tight text-brown',
            block.level === 2 ? 'text-[22px] md:text-[26px]' : 'text-lg md:text-xl',
            anchorOffset,
          )}
        >
          {block.text}
        </Heading>
      );
    }
    case 'imageText':
      return <ImageText block={block} />;
    case 'quote':
      return <Quote block={block} />;
    case 'stats':
      return <Stats block={block} />;
    case 'callout':
      return <Callout block={block} />;
    case 'steps':
      return <Steps block={block} />;
    case 'faqGroup':
    case 'sizeTable':
      return null;
  }
}
