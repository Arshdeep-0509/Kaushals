import Link from 'next/link';

import { Wordmark } from '@/components/common';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  BRAND_LINE,
  FOOTER_LINKS,
  INSTAGRAM_HANDLE,
  PAYMENT_METHODS,
  ROUTES,
  SOCIAL_LINKS,
  WHATSAPP_URL,
  type SocialNetwork,
} from '@/lib/constants';

import { NewsletterForm } from './newsletter-form';
import { SocialIcon } from './social-icon';

const MOBILE_SOCIALS: { network: SocialNetwork; label: string; href: string }[] = [
  ...SOCIAL_LINKS.filter((s) => s.network !== 'youtube'),
  { network: 'whatsapp', label: 'WhatsApp us', href: WHATSAPP_URL },
];

/** < md footer: centred brand, newsletter, accordion link groups. */
export function MobileFooter() {
  return (
    <footer className="flex flex-col gap-8 bg-brown px-5 pt-12 pb-8 text-ivory md:hidden">
      <div className="flex flex-col items-center gap-3 text-center">
        <Wordmark tone="ivory" />
        <p className="text-sm leading-[1.6] text-ivory/80">{BRAND_LINE}</p>
      </div>

      <NewsletterForm
        id="mobile-footer-email"
        variant="boxed"
        label="Join our newsletter"
        labelClassName="text-xs font-medium tracking-[0.22em] text-gold uppercase"
      />

      <Accordion type="multiple" defaultValue={['Shop']} className="border-t border-gold/50">
        {FOOTER_LINKS.map((column) => (
          <AccordionItem key={column.title} value={column.title} className="border-gold/50">
            <AccordionTrigger className="text-ivory max-md:text-[13px] [&>svg]:text-gold">
              {column.title}
            </AccordionTrigger>
            <AccordionContent className="flex flex-col pb-3">
              {column.links.map((link) => (
                <Link
                  key={link.href + link.label}
                  href={link.href}
                  className="flex min-h-10 items-center text-[15px] text-ivory/90 hover:text-gold"
                >
                  {link.label}
                </Link>
              ))}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      <div className="flex flex-col items-center gap-3.5">
        <p className="text-xs tracking-[0.22em] text-gold uppercase">Follow {INSTAGRAM_HANDLE}</p>
        <ul className="flex gap-2" aria-label="Social media">
          {MOBILE_SOCIALS.map((social) => (
            <li key={social.network}>
              <a
                href={social.href}
                {...(social.href !== '#' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                aria-label={social.label}
                className="grid size-11 place-items-center rounded-full border border-ivory/40 text-ivory hover:text-gold"
              >
                <SocialIcon network={social.network} />
              </a>
            </li>
          ))}
        </ul>
      </div>

      <ul className="flex flex-wrap justify-center gap-1.5" aria-label="Accepted payments">
        {PAYMENT_METHODS.map((method) => (
          <li
            key={method}
            className="border border-ivory/50 px-2 py-1 text-[10.5px] tracking-[0.1em] text-ivory"
          >
            {method}
          </li>
        ))}
      </ul>

      <div className="flex flex-col items-center gap-1 text-[13px] text-ivory/85">
        <p className="flex items-center gap-2">
          <Link
            href={ROUTES.page('privacy')}
            className="inline-flex min-h-11 items-center text-ivory/85 hover:text-gold"
          >
            Privacy
          </Link>
          <span aria-hidden>·</span>
          <Link
            href={ROUTES.page('terms')}
            className="inline-flex min-h-11 items-center text-ivory/85 hover:text-gold"
          >
            Terms
          </Link>
        </p>
        <p>© 2026 Kaushal’s. All rights reserved.</p>
      </div>
    </footer>
  );
}
