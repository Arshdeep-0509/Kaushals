import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

import { accountCard } from './account-parts';

/* Loading states for the account pages, shown inside the account layout. */

const rows = (count: number) => Array.from({ length: count }, (_, i) => i);

function OrderCardSkeleton() {
  return (
    <div className={cn(accountCard, 'flex gap-3.5 p-3.5')}>
      <Skeleton className="h-[84px] w-16" />
      <div className="flex flex-1 flex-col justify-center gap-2.5">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-3 w-48 max-w-full" />
      </div>
    </div>
  );
}

/** Mobile: greeting, tiles, order cards. md+: four summary cards. */
export function OverviewSkeleton() {
  return (
    <div role="status" aria-label="Loading your account">
      <div className="flex flex-col gap-7 md:hidden">
        <div className="flex items-center gap-4">
          <Skeleton className="size-14 rounded-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-3 w-48" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {rows(4).map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {rows(3).map((i) => (
            <OrderCardSkeleton key={i} />
          ))}
        </div>
      </div>
      <div className="hidden gap-4 md:grid md:grid-cols-2 lg:gap-6">
        {rows(4).map((i) => (
          <div key={i} className={cn(accountCard, 'flex h-[230px] flex-col gap-3 p-6')}>
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-4 w-40" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Mobile: title, pills, order cards. md+: title and table rows. */
export function OrdersSkeleton() {
  return (
    <div role="status" aria-label="Loading your orders" className="flex flex-col gap-4">
      <Skeleton className="h-8 w-44 max-md:mt-11" />
      <div className="flex gap-2 md:hidden">
        {rows(3).map((i) => (
          <Skeleton key={i} className="h-10 w-24 rounded-full" />
        ))}
      </div>
      <div className="flex flex-col gap-3 md:hidden">
        {rows(4).map((i) => (
          <OrderCardSkeleton key={i} />
        ))}
      </div>
      <div className={cn(accountCard, 'hidden md:block')}>
        {rows(6).map((i) => (
          <div key={i} className="flex h-[65px] items-center gap-10 border-b border-sand px-5">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-6 w-24" />
            <Skeleton className="ml-auto h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Title and two cards: addresses, profile, an order. */
export function AccountCardsSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-4">
      <Skeleton className="h-8 w-44 max-md:mt-11" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-52" />
        <Skeleton className="h-52" />
      </div>
    </div>
  );
}
