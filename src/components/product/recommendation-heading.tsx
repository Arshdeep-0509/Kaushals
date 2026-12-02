import { Ornament } from '@/components/common/ornament';
import { Reveal } from '@/components/motion/reveal';

/** Section frame: 72 / 64 / 40px above; heading left on mobile, centred with ornament md+. */
export function RecommendationHeading({ id, title }: { id: string; title: string }) {
  return (
    <Reveal className="container-site mb-4 flex flex-col gap-3.5 md:mb-6 md:items-center md:text-center lg:mb-10">
      <h2
        id={id}
        className="font-display text-2xl leading-tight text-brown md:text-[30px] lg:text-[clamp(26px,2.6vw,36px)]"
      >
        {title}
      </h2>
      <Ornament className="hidden md:flex" />
    </Reveal>
  );
}

export const recommendationSection = 'pt-10 md:pt-16 lg:pt-[72px]';
