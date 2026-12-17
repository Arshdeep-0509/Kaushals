import { Mail, MessageCircle, Phone, type LucideIcon } from 'lucide-react';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { Button } from '@/components/ui/button';
import { CONTACT } from '@/lib/constants';
import { CONTACT_LINKS } from '@/lib/contact';
import { env } from '@/lib/env';
import { cn } from '@/lib/utils';

const card = 'border border-gold-soft bg-white text-brown';

const OPTIONS: {
  title: string;
  /** Shorter on the mobile tile. */
  short?: string;
  detail: string;
  /** Desktop only, after the detail. */
  note?: string;
  href: string;
  icon: LucideIcon;
  external?: boolean;
  className?: string;
}[] = [
  {
    title: 'WhatsApp',
    detail: CONTACT.whatsapp,
    note: 'fastest reply',
    href: CONTACT_LINKS.whatsapp,
    icon: MessageCircle,
    external: true,
  },
  // The mobile artboard has Call before Email.
  {
    title: 'Email',
    detail: CONTACT.email,
    href: CONTACT_LINKS.email,
    icon: Mail,
    className: 'max-md:order-1',
  },
  {
    title: 'Call us',
    short: 'Call',
    detail: CONTACT.phone,
    href: CONTACT_LINKS.phone,
    icon: Phone,
  },
];

/** WhatsApp, email, phone. Mobile: 84px tiles. Tablet: three cards. lg: stacked rows. */
export function ContactOptions() {
  return (
    <ul className="grid grid-cols-3 gap-2 md:gap-3 lg:grid-cols-1 lg:gap-3.5">
      {OPTIONS.map(({ title, short, detail, note, href, icon: Icon, external, className }) => (
        <li key={title} className={className}>
          <a
            href={href}
            {...(external && { target: '_blank', rel: 'noopener noreferrer' })}
            className={cn(
              card,
              'flex h-[84px] flex-col items-center justify-center gap-2 transition-colors duration-(--duration-fast) ease-luxe hover:border-line',
              'md:h-full md:items-start md:justify-start md:gap-2.5 md:p-5 lg:flex-row lg:items-center lg:gap-4',
            )}
          >
            <Icon
              className="size-[22px] shrink-0 text-gold-deep md:size-[26px]"
              strokeWidth={1.4}
              aria-hidden
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[13px] font-medium md:text-base">
                {short ? (
                  <>
                    <span className="md:hidden">{short}</span>
                    <span className="max-md:hidden">{title}</span>
                  </>
                ) : (
                  title
                )}
              </span>
              <span className="text-[13px] break-words text-brown-soft max-md:hidden lg:text-sm">
                {detail}
                {note ? <span className="max-lg:hidden"> · {note}</span> : null}
              </span>
              {external ? <span className="sr-only">(opens in a new tab)</span> : null}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** The studio on a map once NEXT_PUBLIC_MAPS_EMBED_URL is set; a labelled slot until then. */
function StudioMap() {
  const src = env.NEXT_PUBLIC_MAPS_EMBED_URL;
  if (!src) return <ImagePlaceholder ratio="16/9" label="Map embed" decorative />;
  return (
    <iframe
      src={src}
      title="Studio location map"
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      allowFullScreen
      className="aspect-video w-full border-0"
    />
  );
}

/** Address, map and directions. Tablet: text beside the map, without a card. */
export function StudioCard() {
  const { line1, line2, mapsUrl } = CONTACT.studio;
  const directions = {
    href: mapsUrl,
    ...(mapsUrl.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' }),
  };
  return (
    <section
      aria-labelledby="studio-title"
      className={cn(
        card,
        'flex flex-col gap-2.5 p-[18px] md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:items-center md:max-lg:gap-4 md:max-lg:border-0 md:max-lg:bg-transparent md:max-lg:p-0 lg:gap-3 lg:p-5',
      )}
    >
      <div className="flex flex-col gap-2 lg:gap-3">
        <h2
          id="studio-title"
          className="font-display text-[19px] md:text-[22px] lg:font-sans lg:text-base lg:font-medium"
        >
          Visit the studio
        </h2>
        <address className="text-sm leading-[1.7] text-brown-soft not-italic md:text-[15px] lg:text-sm">
          {line1}
          <br />
          {line2}
        </address>
        <a
          {...directions}
          className="inline-flex min-h-11 items-center self-start text-sm underline decoration-gold underline-offset-4 hover:text-ink max-md:hidden lg:hidden"
        >
          Get directions
        </a>
      </div>
      <StudioMap />
      <Button
        asChild
        variant="outline"
        className="h-[46px] w-full text-xs font-medium tracking-[0.16em] uppercase md:hidden"
      >
        <a {...directions}>Get directions</a>
      </Button>
      <a
        {...directions}
        className="inline-flex min-h-11 items-center self-start text-sm underline decoration-gold underline-offset-4 hover:text-ink max-lg:hidden"
      >
        Get directions
      </a>
    </section>
  );
}
