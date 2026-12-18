import Link from 'next/link';

import { Ornament } from '@/components/common/ornament';
import { Wordmark } from '@/components/common/wordmark';
import { Stagger, StaggerItem } from '@/components/motion/stagger';
import { BRAND_LINE, FOOTER_LINKS, PAYMENT_METHODS, ROUTES, SOCIAL_LINKS } from '@/lib/constants';

import { NewsletterForm } from './newsletter-form';
import { SocialIcon } from './social-icon';
import { CookiePreferencesButton } from './consent';

const columnHeading = 'mb-1 text-xs font-medium tracking-[0.22em] text-gold uppercase';
const footerLink = 'link-underline self-start py-0.5 text-sm text-ivory hover:text-gold-soft';

/** md+ footer. Brown ground, ivory type, gold headings. */
export function Footer() {
  return (
    <footer className="hidden bg-brown text-ivory md:block">
      <div className="container-site flex flex-col gap-12 pt-18 pb-8">
        <Stagger className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-10" count={5}>
          <StaggerItem className="flex flex-col gap-4">
            <Wordmark tone="ivory" className="self-start md:text-[26px] lg:text-[26px]" />
            <p className="max-w-[260px] text-sm leading-[1.7] text-ivory/80">{BRAND_LINE}</p>
          </StaggerItem>

          {FOOTER_LINKS.map((column) => (
            <StaggerItem key={column.title}>
              <nav aria-label={column.title} className="flex flex-col gap-3">
                <h2 className={columnHeading}>{column.title}</h2>
                {column.links.map((link) => (
                  <Link key={link.href + link.label} href={link.href} className={footerLink}>
                    {link.label}
                  </Link>
                ))}
              </nav>
            </StaggerItem>
          ))}

          <StaggerItem className="flex flex-col gap-3">
            <h2 className={columnHeading}>Newsletter</h2>
            <NewsletterForm
              id="footer-email"
              variant="underline"
              label="New collections and private sales, first."
              labelClassName="text-sm leading-relaxed text-ivory/85"
            />
          </StaggerItem>
        </Stagger>

        <Ornament className="[&>span:not(:nth-child(2))]:flex-1 [&>span:not(:nth-child(2))]:bg-gold/60" />

        <div className="flex flex-wrap items-center justify-between gap-6 text-[13px] text-ivory/85">
          <ul className="flex gap-1" aria-label="Social media">
            {SOCIAL_LINKS.map((social) => (
              <li key={social.network}>
                <a
                  href={social.href}
                  {...(social.href !== '#' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  aria-label={social.label}
                  className="grid size-11 place-items-center text-ivory hover:text-gold"
                >
                  <SocialIcon network={social.network} />
                </a>
              </li>
            ))}
          </ul>
          <ul className="flex flex-wrap gap-2" aria-label="Accepted payments">
            {PAYMENT_METHODS.map((method) => (
              <li
                key={method}
                className="border border-ivory/50 px-2.5 py-1 text-[11px] tracking-[0.1em] text-ivory"
              >
                {method}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-5">
            <span>© 2026 Kaushal’s. All rights reserved.</span>
            <Link href={ROUTES.page('privacy')} className="text-ivory/85 hover:text-gold">
              Privacy
            </Link>
            <Link href={ROUTES.page('terms')} className="text-ivory/85 hover:text-gold">
              Terms
            </Link>
            <CookiePreferencesButton className="text-ivory/85 hover:text-gold" />
          </div>
        </div>
      </div>
    </footer>
  );
}
