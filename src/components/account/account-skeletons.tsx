import { OwnMobileHeader } from '@/components/layout/own-mobile-header';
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

/** Title and two cards: addresses, profile. */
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

/** An order: title bar (mobile) or heading, tracker, item rows and the two side cards. */
export function OrderDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading your order">
      <OwnMobileHeader />
      <div className="grid h-14 place-items-center border-b border-gold-soft bg-white md:hidden">
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="container-site flex flex-col gap-6 pt-5 pb-8 md:gap-7 md:pt-20 md:pb-16 lg:max-w-[1200px] lg:pb-24">
        <Skeleton className="h-5 w-56 md:h-11 md:w-72" />
        <Skeleton className="h-72 md:h-44" />
        <div className="flex flex-col gap-7 lg:flex-row lg:gap-10">
          <div className="flex flex-1 flex-col gap-5">
            {rows(2).map((i) => (
              <div key={i} className="flex gap-4">
                <Skeleton className="h-[101px] w-19 md:h-[120px] md:w-[90px] lg:h-[146px] lg:w-[110px]" />
                <div className="flex flex-1 flex-col gap-2.5">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-28" />
                </div>
              </div>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:w-[380px] lg:grid-cols-1">
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
          </div>
        </div>
      </div>
    </div>
  );
}
