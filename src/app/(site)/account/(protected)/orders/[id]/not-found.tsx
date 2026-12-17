import Link from 'next/link';

import { accountCard } from '@/components/account/account-parts';
import { OrderFrame } from '@/components/account/order-detail';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/constants';

/** Unknown order, or one that belongs to somebody else (never say which). */
export default function OrderNotFound() {
  return (
    <OrderFrame title="Order not found">
      {/* No action bar here: bring the mobile tab bar back. */}
      <span hidden data-show-tab-bar="" />
      <h1 className="mt-3 mb-5 hidden font-display text-4xl text-brown md:block">
        Order not found
      </h1>
      <div className={`${accountCard} flex flex-col items-start gap-4 p-[18px] md:p-6`}>
        <p className="text-[15px] text-brown">We can’t find that order in your account.</p>
        <Button asChild variant="outline" className="h-12 px-7">
          <Link href={ROUTES.orders}>All orders</Link>
        </Button>
      </div>
    </OrderFrame>
  );
}
