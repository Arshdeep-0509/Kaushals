import Link from 'next/link';

import { accountCard, AccountPageTitle } from '@/components/account/account-parts';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/constants';

/** Unknown order, or one that belongs to somebody else (never say which). */
export default function OrderNotFound() {
  return (
    <section className="flex flex-col gap-4">
      <AccountPageTitle title="Order not found" />
      <div className={`${accountCard} flex flex-col items-start gap-4 p-[18px] md:p-6`}>
        <p className="text-[15px] text-brown">We can’t find that order in your account.</p>
        <Button asChild variant="outline" className="h-12 px-7">
          <Link href={ROUTES.orders}>All orders</Link>
        </Button>
      </div>
    </section>
  );
}
