import type { Metadata } from 'next';

import {
  AccountCardsSkeleton,
  OrderDetailSkeleton,
  OrdersSkeleton,
  OverviewSkeleton,
} from '@/components/account/account-skeletons';
import { CartSkeleton } from '@/components/cart/cart-skeleton';
import { CheckoutSkeleton } from '@/components/checkout/checkout-skeleton';
import {
  SkeletonCard,
  SkeletonGallery,
  SkeletonHero,
  SkeletonPanel,
  SkeletonTable,
  SkeletonText,
} from '@/components/common/skeletons';
import { HomeSkeleton } from '@/components/home/home-skeleton';
import { OfflineBannerView } from '@/components/layout/offline-banner';
import { ListingSkeleton } from '@/components/listing/listing-skeleton';
import { ContactSkeleton, ContentPageSkeleton } from '@/components/pages/page-skeletons';
import { ProductSkeleton } from '@/components/product/product-skeleton';
import { WishlistSkeleton } from '@/components/wishlist/wishlist-skeleton';
import { getCollection } from '@/lib/data';

import { EmptyStates, ErrorPanels, Interactive } from './states-showcase';
import { buildMetadata } from '@/lib/seo';
import { ROUTES } from '@/lib/constants';

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'Styleguide · States',
    description: 'Loading, empty, error, offline, consent and toast states.',
    path: `${ROUTES.styleguide}/states`,
    noindex: true,
  });
}

/** A labelled frame around one state. */
function Specimen({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex flex-col gap-0.5">
        <span className="text-label text-brown">{title}</span>
        {note ? <span className="text-sm text-brown-soft">{note}</span> : null}
      </figcaption>
      <div className="overflow-hidden border border-dashed border-line bg-ivory">{children}</div>
    </figure>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-8 border-t border-gold-soft pt-10">
      <h2 id={id} className="text-h2 font-display text-brown">
        {title}
      </h2>
      {children}
    </section>
  );
}

const PAGE_SKELETONS = [
  { title: 'Home', node: <HomeSkeleton /> },
  { title: 'Listing · search', node: <ListingSkeleton /> },
  { title: 'Product', node: <ProductSkeleton /> },
  { title: 'Bag', node: <CartSkeleton /> },
  { title: 'Wishlist', node: <WishlistSkeleton /> },
  { title: 'Static page', node: <ContentPageSkeleton /> },
  { title: 'Contact', node: <ContactSkeleton /> },
  { title: 'Account overview', node: <OverviewSkeleton /> },
  { title: 'Account orders', node: <OrdersSkeleton /> },
  { title: 'Account addresses · profile', node: <AccountCardsSkeleton /> },
  { title: 'Order detail', node: <OrderDetailSkeleton /> },
  { title: 'Checkout', node: <CheckoutSkeleton /> },
];

/** Internal reference for every system state: skeletons, empty states, errors, banners, toasts. */
export default async function StatesStyleguide() {
  const bestsellers = (await getCollection('bestsellers', undefined, { first: 4 }))?.products ?? [];

  return (
    <div className="container-site flex flex-col gap-14 pt-10 pb-24">
      <header className="flex flex-col gap-2">
        <p className="text-label text-gold-deep">Styleguide</p>
        <h1 className="text-h1 font-display text-brown">States</h1>
        <p className="max-w-[640px] text-15 text-brown-soft">
          Loading, empty, error, offline, consent and toast states. Resize the window to see each
          skeleton at mobile, tablet and desktop widths.
        </p>
      </header>

      <Section id="primitives" title="Skeleton primitives">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <Specimen title="SkeletonText" note="lines={3}">
            <SkeletonText className="p-5" />
          </Specimen>
          <Specimen title="SkeletonCard">
            <SkeletonCard className="max-w-[220px] p-5" />
          </Specimen>
          <Specimen title="SkeletonGallery">
            <SkeletonGallery className="max-w-[320px] p-5" />
          </Specimen>
          <Specimen title="SkeletonPanel">
            <SkeletonPanel className="m-5" />
          </Specimen>
          <Specimen title="SkeletonTable" note="Columns past the second hide on mobile.">
            <SkeletonTable className="m-5" />
          </Specimen>
          <Specimen title="SkeletonHero" note="intro">
            <SkeletonHero intro />
          </Specimen>
        </div>
      </Section>

      <Section id="pages" title="Page skeletons (loading.tsx)">
        <div className="flex flex-col gap-10">
          {PAGE_SKELETONS.map(({ title, node }) => (
            <Specimen key={title} title={title}>
              {node}
            </Specimen>
          ))}
        </div>
      </Section>

      <Section id="empty" title="Empty states">
        <EmptyStates bestsellers={bestsellers} />
      </Section>

      <Section id="errors" title="Error panels">
        <ErrorPanels />
      </Section>

      <Section id="banners" title="Banners">
        <Specimen title="OfflineBanner" note="Under the header while navigator.onLine is false.">
          <OfflineBannerView />
        </Specimen>
        <Specimen
          title="Route progress"
          note="2px gold bar at the top of the viewport, after 200ms of navigation."
        >
          <div className="h-0.5 w-3/5 bg-gold" />
        </Specimen>
      </Section>

      <Section id="interactive" title="Consent, confirmations and toasts">
        <Interactive />
      </Section>
    </div>
  );
}
