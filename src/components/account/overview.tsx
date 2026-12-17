import Link from 'next/link';
import { ChevronRight, Heart, MapPin, Package, User, type LucideIcon } from 'lucide-react';

import { formatDate, itemsLabel } from '@/lib/account/format';
import type { Address, Customer, Order } from '@/lib/account/types';
import { ROUTES } from '@/lib/constants';
import { cn, formatINR } from '@/lib/utils';

import { accountCard, accountLink, AddressLines, NoOrders } from './account-parts';
import { SignOutLink } from './account-nav';
import { OrderCard } from './order-card';
import { StatusPill } from './status-pill';
import { WishlistCount, WishlistSummary } from './wishlist-summary';

type OverviewProps = {
  customer: Customer;
  /** The latest three. */
  orders: Order[];
};

const wishlistHref = `${ROUTES.wishlist}?from=account`;

const defaultAddressOf = (customer: Customer): Address | undefined =>
  customer.addresses.find((a) => a.id === customer.defaultAddressId) ?? customer.addresses[0];

/* ------------------------------------------------------------------------ md+ */

function SummaryCard({
  id,
  title,
  children,
  links,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
  links: { label: string; href: string; description?: string }[];
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(accountCard, 'flex flex-col gap-3 p-[22px] text-brown lg:p-6')}
    >
      <h2 id={id} className="font-display text-xl">
        {title}
      </h2>
      {children}
      <div className="mt-auto flex flex-wrap gap-x-6">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-label={link.description}
            className={accountLink}
          >
            {link.label}
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Tablet and desktop: four summary cards beside the sidebar or under the tabs. */
function OverviewCards({ customer, orders }: OverviewProps) {
  const [latest] = orders;
  const address = defaultAddressOf(customer);
  return (
    <div className="hidden gap-4 md:grid md:grid-cols-2 lg:gap-6">
      <SummaryCard
        id="overview-order"
        title="Recent order"
        links={
          latest
            ? [
                {
                  label: 'View',
                  href: ROUTES.order(latest.id),
                  description: `View order #${latest.number}`,
                },
                { label: 'All orders', href: ROUTES.orders },
              ]
            : [{ label: 'Start shopping', href: ROUTES.shop }]
        }
      >
        {latest ? (
          <>
            <StatusPill status={latest.fulfillmentStatus} />
            <p className="text-[15px] leading-[1.7]">
              <span className="font-medium">Order #{latest.number}</span>
              <br />
              {formatDate(latest.processedAt)} · {itemsLabel(latest.itemCount)}
              <br />
              {formatINR(latest.total.amount)}
            </p>
          </>
        ) : (
          <p className="text-[15px]">No orders yet</p>
        )}
      </SummaryCard>

      <SummaryCard
        id="overview-address"
        title="Default address"
        links={[{ label: address ? 'Manage addresses' : 'Add an address', href: ROUTES.addresses }]}
      >
        {address ? (
          <AddressLines address={address} />
        ) : (
          <p className="text-[15px]">No address saved yet.</p>
        )}
      </SummaryCard>

      <SummaryCard
        id="overview-wishlist"
        title="Wishlist"
        links={[{ label: 'View wishlist', href: wishlistHref }]}
      >
        <WishlistSummary />
      </SummaryCard>

      <SummaryCard
        id="overview-help"
        title="Need help?"
        links={[
          { label: 'Help & FAQ', href: ROUTES.page('faq') },
          { label: 'Contact us', href: ROUTES.contact },
        ]}
      >
        <p className="text-[15px] leading-[1.7]">Returns, exchanges and order questions.</p>
      </SummaryCard>
    </div>
  );
}

/* --------------------------------------------------------------------- Mobile */

const TILES: { label: string; href: string; icon: LucideIcon }[] = [
  { label: 'Orders', href: ROUTES.orders, icon: Package },
  { label: 'Addresses', href: ROUTES.addresses, icon: MapPin },
  { label: 'Profile', href: ROUTES.profile, icon: User },
  { label: 'Wishlist', href: wishlistHref, icon: Heart },
];

const HELP = [
  { label: 'Help & FAQ', href: ROUTES.page('faq') },
  { label: 'Returns & exchanges', href: ROUTES.page('returns') },
];

const mobileHeading = 'font-display text-[22px] leading-tight text-brown';
const helpRow =
  'flex min-h-[52px] w-full items-center justify-between border-b border-gold-soft text-left text-[15px]';

/** Mobile: greeting, four tiles, the last three orders, default address, help and sign out. */
function OverviewMobile({ customer, orders }: OverviewProps) {
  const address = defaultAddressOf(customer);
  return (
    <div className="flex flex-col gap-7 text-brown md:hidden">
      <div className="flex items-center gap-4">
        <span
          aria-hidden
          className="grid size-14 shrink-0 place-items-center rounded-full bg-brown font-display text-[22px] text-ivory"
        >
          {customer.firstName.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-[26px] leading-tight break-words">
            Hello, <em className="italic">{customer.firstName}</em>
          </h1>
          <p className="truncate text-[13px] text-brown-soft">{customer.email}</p>
        </div>
      </div>

      <nav aria-label="Account" className="grid grid-cols-2 gap-2.5">
        {TILES.map(({ label, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(accountCard, 'flex min-h-24 flex-col justify-between p-4')}
          >
            <Icon className="size-[22px] text-gold-deep" strokeWidth={1.4} aria-hidden />
            <span className="text-[15px] font-medium">
              {label} {label === 'Wishlist' ? <WishlistCount /> : null}
            </span>
          </Link>
        ))}
      </nav>

      <section aria-labelledby="m-orders" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 id="m-orders" className={mobileHeading}>
            Recent orders
          </h2>
          {orders.length ? (
            <Link href={ROUTES.orders} className={accountLink}>
              View all
            </Link>
          ) : null}
        </div>
        {orders.length ? (
          <ul className="flex flex-col gap-3">
            {orders.map((order) => (
              <li key={order.id}>
                <OrderCard order={order} />
              </li>
            ))}
          </ul>
        ) : (
          <NoOrders />
        )}
      </section>

      <section aria-labelledby="m-address" className="flex flex-col gap-3">
        <h2 id="m-address" className={mobileHeading}>
          Default address
        </h2>
        <div className={cn(accountCard, 'p-[18px]')}>
          {address ? (
            <AddressLines address={address} />
          ) : (
            <p className="text-[15px]">No address saved yet.</p>
          )}
        </div>
        <Link href={ROUTES.addresses} className={cn(accountLink, 'self-start')}>
          {address ? 'Manage addresses' : 'Add an address'}
        </Link>
      </section>

      <div className="flex flex-col border-t border-gold-soft">
        {HELP.map(({ label, href }) => (
          <Link key={href} href={href} className={helpRow}>
            {label}
            <ChevronRight className="size-[18px]" strokeWidth={1.4} aria-hidden />
          </Link>
        ))}
        <SignOutLink className={helpRow} />
      </div>
    </div>
  );
}

export function AccountOverview(props: OverviewProps) {
  return (
    <>
      <OverviewMobile {...props} />
      <OverviewCards {...props} />
    </>
  );
}
