import { SkeletonCard } from '@/components/common/skeleton-card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** The wishlist grid: 2 columns (12px page padding) · md 3 · lg 3 · xl 4. */
export const WISHLIST_GRID =
  'grid grid-cols-2 gap-x-2.5 gap-y-6 max-md:-mx-2 md:grid-cols-3 md:gap-x-4 md:gap-y-8 lg:gap-x-6 lg:gap-y-10 xl:grid-cols-4';

/** Cards per breakpoint: 4 (2 columns), 6 (3), 8 (4). */
export function WishlistGridSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading your wishlist"
      className={cn(WISHLIST_GRID, 'mt-6 md:mt-8')}
    >
      {Array.from({ length: 8 }, (_, i) => (
        <SkeletonCard
          key={i}
          className={cn(i >= 4 && 'max-md:hidden', i >= 6 && 'md:max-xl:hidden')}
        />
      ))}
    </div>
  );
}

/** Route fallback while the page streams: title bars, then the grid skeleton. */
export function WishlistSkeleton() {
  return (
    <div className="container-site pt-6 pb-16 md:pt-8 lg:pt-10">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="mt-3 h-9 w-48 md:h-11 md:w-60" />
      <WishlistGridSkeleton />
    </div>
  );
}
