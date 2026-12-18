import Link from 'next/link';

import { Wordmark } from '@/components/common/wordmark';
import {
  BRAND_LINE,
  FOOTER_LINKS,
  INSTAGRAM_HANDLE,
  PAYMENT_METHODS,
  ROUTES,
  SOCIAL_LINKS,
  type SocialNetwork,
} from '@/lib/constants';
import { CONTACT_LINKS } from '@/lib/contact';

import { NewsletterForm } from './newsletter-form';
import { SocialIcon } from './social-icon';
import { CookiePreferencesButton } from './consent';

const MOBILE_SOCIALS: { network: SocialNetwork; label: string; href: string }[] = [
  ...SOCIAL_LINKS.filter((s) => s.network !== 'youtube'),
  { network: 'whatsapp', label: 'WhatsApp us', href: CONTACT_LINKS.whatsapp },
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

      {/* Native <details>: accessible disclosure with zero JS on every page. */}
      <div className="border-t border-gold/50">
        {FOOTER_LINKS.map((column, index) => (
          <details key={column.title} open={index === 0} className="group border-b border-gold/50">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[13px] font-medium tracking-[0.2em] text-ivory uppercase [&::-webkit-details-marker]:hidden">
              {column.title}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.4}
                strokeLinecap="round"
                aria-hidden
                className="size-[18px] shrink-0 text-gold"
              >
                <path d="M5 12h14" />
                <path
                  d="M12 5v14"
                  className="origin-center transition-transform duration-(--duration-base) ease-luxe [transform-box:fill-box] group-open:scale-y-0"
                />
              </svg>
            </summary>
            <div className="flex flex-col pb-3">
              {column.links.map((link) => (
                <Link
                  key={link.href + link.label}
                  href={link.href}
                  className="flex min-h-11 items-center text-[15px] text-ivory/90 hover:text-gold"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </details>
        ))}
      </div>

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
          <span aria-hidden>·</span>
          <CookiePreferencesButton className="inline-flex min-h-11 items-center text-ivory/85 hover:text-gold" />
        </p>
        <p>© 2026 Kaushal’s. All rights reserved.</p>
      </div>
    </footer>
  );
}
