import Link from 'next/link';

import { ItalicTitle } from '@/components/common/italic-title';
import { ImageReveal } from '@/components/motion/image-reveal';
import { Stagger, StaggerItem } from '@/components/motion/stagger';
import { Button } from '@/components/ui/button';
import type { Editorial as EditorialContent } from '@/lib/types';

/**
 * "Our craft" split. Mobile: stacked. Tablet/desktop: image left, text right, centred
 * vertically. Desktop adds a 64px gold rule under the title.
 */
export function Editorial({ content }: { content: EditorialContent }) {
  const image = content.image.url ? content.image : undefined;

  return (
    <section
      aria-labelledby="home-editorial"
      className="container-site grid gap-5 py-12 md:grid-cols-2 md:items-center md:gap-10 md:py-18 lg:gap-[clamp(32px,6vw,96px)] lg:py-24"
    >
      <ImageReveal
        ratio="4/5"
        label={content.image.label ?? 'Editorial image · 4:5'}
        {...(image ? { image, sizes: '(min-width: 768px) 50vw, 100vw' } : {})}
      />

      <Stagger className="flex flex-col gap-5 lg:max-w-[520px] lg:gap-[22px]" count={5}>
        <StaggerItem>
          <p className="text-eyebrow">{content.eyebrow}</p>
        </StaggerItem>
        <StaggerItem>
          <h2
            id="home-editorial"
            className="font-display text-[30px] leading-[1.2] text-brown md:text-[34px] md:leading-[1.15] lg:text-[clamp(30px,3.4vw,48px)]"
          >
            <ItalicTitle title={content.title} italic={content.titleItalic} />
          </h2>
        </StaggerItem>
        <StaggerItem className="hidden lg:block">
          <span aria-hidden className="block h-px w-16 bg-gold" />
        </StaggerItem>
        <StaggerItem>
          <p className="text-[15px] leading-[1.7] text-brown md:text-base lg:leading-[1.75]">
            {content.body}
          </p>
        </StaggerItem>
        <StaggerItem>
          <Button
            asChild
            variant="outline"
            className="h-[50px] w-full md:w-auto md:self-start md:px-7 lg:px-[30px]"
          >
            <Link href={content.ctaHref}>{content.ctaLabel}</Link>
          </Button>
        </StaggerItem>
      </Stagger>
    </section>
  );
}
