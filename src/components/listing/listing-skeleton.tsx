import { SkeletonCard } from '@/components/common/skeleton-card';
import { Skeleton } from '@/components/ui/skeleton';

/** Suspense fallback for listing pages: same frame as ListingPage, so nothing shifts. */
export function ListingSkeleton() {
  return (
    <div role="status" aria-label="Loading products" className="container-site pt-6 pb-24">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-6 mb-7 aspect-[1440/220] w-full" />
      <div className="flex items-baseline justify-between gap-4 border-b border-gold-soft pb-5">
        <Skeleton className="h-11 w-56" />
        <Skeleton className="h-11 w-[290px]" />
      </div>
      <div className="flex gap-10 pt-6">
        <div className="hidden w-[260px] shrink-0 flex-col gap-6 lg:flex xl:w-[280px]">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <div className="grid flex-1 grid-cols-2 gap-x-2.5 gap-y-6 md:grid-cols-3 md:gap-x-4 md:gap-y-8 lg:gap-x-6 lg:gap-y-10 2xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
