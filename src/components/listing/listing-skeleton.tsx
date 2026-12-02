import { SkeletonCard } from '@/components/common/skeleton-card';
import { Skeleton } from '@/components/ui/skeleton';

/** Cards per breakpoint: 8 (2 columns), 9 (3 columns), 12 (3–4 columns with the sidebar). */
const CARD_VISIBILITY = Array.from({ length: 12 }, (_, i) =>
  i < 8 ? '' : i < 9 ? 'hidden md:flex' : 'hidden lg:flex',
);

/**
 * Loading state for listing pages (loading.tsx and the page's Suspense fallback), per the
 * States artboards: breadcrumb and H1 bars, the toolbar (mobile / tablet) or the title row
 * and sidebar (desktop), then a SkeletonCard grid. No spinners. Same frame as ListingPage,
 * so nothing shifts when the page streams in.
 */
export function ListingSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading products"
      className="container-site pt-4 pb-8 md:pt-6 md:pb-16 lg:pb-24"
    >
      <Skeleton className="h-3.5 w-32 md:h-4 md:w-40" />
      <div className="mt-3 flex items-end justify-between gap-4 md:mt-4 md:mb-5 lg:mt-6 lg:mb-0 lg:border-b lg:border-gold-soft lg:pb-5">
        <Skeleton className="h-9 w-48 md:h-11 md:w-60" />
        <Skeleton className="hidden h-11 w-[290px] lg:block" />
      </div>

      {/* Mobile: sub-category chips. Tablet: the sticky toolbar. */}
      <div className="mt-4 mb-4 flex gap-2 md:mt-0 md:mb-6 md:items-center md:gap-3 md:border-y md:border-gold-soft md:py-3 lg:hidden">
        <Skeleton className="hidden h-[46px] w-36 md:block" />
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[38px] w-20 shrink-0 rounded-pill md:h-10" />
        ))}
        <Skeleton className="ml-auto hidden h-[46px] w-[220px] md:block" />
      </div>

      <div className="flex gap-10 lg:pt-6">
        <div className="hidden w-[260px] shrink-0 flex-col gap-6 lg:flex xl:w-[280px]">
          <Skeleton className="h-5 w-24" />
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <div className="-mx-2 grid flex-1 grid-cols-2 gap-x-2.5 gap-y-6 md:mx-0 md:grid-cols-3 md:gap-x-4 md:gap-y-8 lg:gap-x-6 lg:gap-y-10 2xl:grid-cols-4">
          {CARD_VISIBILITY.map((visibility, i) => (
            <SkeletonCard key={i} className={visibility} />
          ))}
        </div>
      </div>
    </div>
  );
}
