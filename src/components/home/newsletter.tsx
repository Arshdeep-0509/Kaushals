import { ItalicTitle } from '@/components/common/italic-title';
import type { SectionCopy } from '@/lib/types';

import { NewsletterSignup } from './newsletter-signup';

/** White band, centred, max 640px: heading, line of copy and the signup form. */
export function Newsletter({ copy }: { copy: SectionCopy }) {
  return (
    <section aria-labelledby="home-newsletter" className="bg-white">
      <div className="mx-auto flex max-w-[640px] flex-col items-center gap-3 px-5 py-11 text-center md:gap-3.5 md:px-8 md:py-16 lg:gap-4.5 lg:py-24">
        {copy.eyebrow ? <p className="hidden text-eyebrow lg:block">{copy.eyebrow}</p> : null}
        <h2 id="home-newsletter" className="text-h2 text-brown">
          <ItalicTitle title={copy.title} italic={copy.titleItalic} />
        </h2>
        {copy.body ? (
          <p className="text-[15px] leading-[1.6] text-brown md:text-base">{copy.body}</p>
        ) : null}
        <NewsletterSignup />
      </div>
    </section>
  );
}
