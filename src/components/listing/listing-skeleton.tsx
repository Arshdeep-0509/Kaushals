import { SkeletonCard } from '@/components/common/skeleton-card';
import { Skeleton } from '@/components/ui/skeleton';

/** Suspense fallback for listing pages: same frame as ListingPage, so nothing shifts. */
export function ListingSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading products"
      className="container-site pt-4 pb-8 md:pt-6 md:pb-16 lg:pb-24"
    >
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-6 mb-7 hidden aspect-[1440/220] w-full lg:block" />
      <div className="mt-1.5 flex items-baseline justify-between gap-4 md:mt-3 md:mb-5 lg:mt-0 lg:mb-0 lg:border-b lg:border-gold-soft lg:pb-5">
        <Skeleton className="h-9 w-48 md:h-11 md:w-56" />
        <Skeleton className="hidden h-11 w-[290px] lg:block" />
      </div>
      {/* Sub-category chips (mobile) / sticky toolbar (tablet). */}
      <Skeleton className="mt-4 mb-4 h-[38px] w-full md:mt-0 md:mb-4 md:h-[70px] lg:hidden" />
      <div className="flex gap-10 lg:pt-6">
        <div className="hidden w-[260px] shrink-0 flex-col gap-6 lg:flex xl:w-[280px]">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <div className="-mx-2 grid flex-1 grid-cols-2 gap-x-2.5 gap-y-6 md:mx-0 md:grid-cols-3 md:gap-x-4 md:gap-y-8 lg:gap-x-6 lg:gap-y-10 2xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
