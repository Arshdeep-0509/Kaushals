import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { Address } from '@/lib/account/types';
import { ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';

/* Small server-safe pieces shared by the account pages. */

export const accountCard = 'border border-gold-soft bg-white';
export const accountLink =
  'inline-flex min-h-11 items-center text-sm text-brown underline decoration-gold underline-offset-4 hover:text-ink';

/**
 * Title of an account sub-page. Mobile: "← My account" and the page's h1. From md the layout
 * already shows "Hello, …" as the h1 above the tabs or sidebar, so this is an h2.
 */
export function AccountPageTitle({ title, mobileTitle }: { title: string; mobileTitle?: string }) {
  return (
    <>
      <div className="md:hidden">
        <Link
          href={ROUTES.account}
          className="-ml-1.5 inline-flex min-h-11 items-center gap-1 text-sm text-brown"
        >
          <ChevronLeft className="size-[18px]" strokeWidth={1.4} aria-hidden />
          My account
        </Link>
        <h1 className="mt-1 font-display text-[28px] leading-tight text-brown">
          {mobileTitle ?? title}
        </h1>
      </div>
      <h2 className="hidden font-display text-[26px] leading-tight text-brown md:block">{title}</h2>
    </>
  );
}

export function AddressLines({ address, className }: { address: Address; className?: string }) {
  const lines = [
    [address.firstName, address.lastName].filter(Boolean).join(' '),
    address.address1,
    address.address2,
    address.landmark,
    `${address.city}, ${address.state} ${address.zip}`,
    address.country,
    address.phone && `+91 ${address.phone}`,
  ].filter(Boolean);
  return (
    <address className={cn('text-[15px] leading-[1.75] not-italic', className)}>
      {lines.map((line, index) => (
        <span key={index} className="block">
          {line}
        </span>
      ))}
    </address>
  );
}

export function NoOrders({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        accountCard,
        'flex flex-col items-center gap-4 px-6 py-12 text-center',
        className,
      )}
    >
      <p className="font-display text-[22px] text-brown">No orders yet</p>
      <p className="text-sm text-brown-soft">When you place an order, you can follow it here.</p>
      <Button asChild className="h-[50px] px-8">
        <Link href={ROUTES.shop}>Start shopping</Link>
      </Button>
    </div>
  );
}
