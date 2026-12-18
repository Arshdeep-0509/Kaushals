import type { Metadata } from 'next';
import { Suspense } from 'react';

import { JsonLd } from '@/components/common/json-ld';
import { ContactForm } from '@/components/pages/contact-form';
import { ContactOptions, StudioCard } from '@/components/pages/contact-options';
import { PageHero } from '@/components/pages/page-parts';
import { ContactFormSkeleton } from '@/components/pages/page-skeletons';
import { CONTACT, ROUTES } from '@/lib/constants';
import { contactJsonLd, contactPrefill } from '@/lib/contact';
import { getCustomer } from '@/lib/data';
import { env } from '@/lib/env';
import { buildMetadata } from '@/lib/seo';

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'Contact us',
    description:
      'Write, call or message us about an order, a size, or a custom or bridal piece. Or visit the studio.',
    path: ROUTES.contact,
  });
}

/** Prefilled from the link (?order=, ?topic=) and the signed-in customer. */
async function PrefilledForm({ searchParams }: PageProps<'/pages/contact'>) {
  const [params, customer] = await Promise.all([searchParams, getCustomer()]);
  const { order, topic } = contactPrefill(params);
  return (
    // Keyed: another "Need help?" link starts a form for that order.
    <ContactForm
      key={`${order}|${topic ?? ''}`}
      order={order}
      topic={topic}
      name={[customer?.firstName, customer?.lastName].filter(Boolean).join(' ')}
      email={customer?.email ?? ''}
    />
  );
}

/**
 * Contact. lg: options and studio in a left column, the form beside them. md: three cards,
 * the form, then the studio row. Mobile: three tiles, the form, the studio card. One source
 * order for all of them; from lg the grid places the studio under the options.
 */
export default function ContactPage(props: PageProps<'/pages/contact'>) {
  return (
    <>
      <JsonLd data={contactJsonLd(env.NEXT_PUBLIC_SITE_URL)} />
      <PageHero
        eyebrow="We’re here to help"
        title="Contact Us"
        italic="Us"
        intro={`We reply within ${CONTACT.replyTime}, ${CONTACT.hours}.`}
        path={ROUTES.contact}
      />
      <div className="container-site flex flex-col gap-5 pt-5 pb-8 md:gap-7 md:pt-10 md:pb-16 lg:grid lg:max-w-[1200px] lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-3.5 lg:pt-16 lg:pb-24">
        <ContactOptions />
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Suspense fallback={<ContactFormSkeleton />}>
            <PrefilledForm {...props} />
          </Suspense>
        </div>
        <div className="lg:col-start-1 lg:row-start-2">
          <StudioCard />
        </div>
      </div>
    </>
  );
}
