import { OwnMobileHeader } from '@/components/layout/own-mobile-header';
import { SkeletonGallery, SkeletonText } from '@/components/common/skeletons';
import { Skeleton } from '@/components/ui/skeleton';

/** Product page fallback: same frame as ProductPage (gallery + buy panel), no spinners. */
export function ProductSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading product"
      className="pb-16 md:container-site md:pt-5 lg:pt-6 lg:pb-24"
    >
      {/* The page brings its own mobile header: hide the site's from the first paint. */}
      <OwnMobileHeader />
      <Skeleton className="h-14 w-full md:hidden" />
      <Skeleton className="mb-5 hidden h-4 w-56 md:block lg:mb-6" />
      <div className="md:flex md:items-start md:gap-7 lg:gap-[clamp(32px,4vw,64px)]">
        <SkeletonGallery className="md:w-[420px] md:shrink-0 lg:w-auto lg:flex-[999_1_560px]" />
        <div className="flex flex-col gap-3 px-5 pt-5 md:flex-1 md:px-0 md:pt-0 lg:max-w-[480px] lg:flex-[1_1_380px]">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-6 w-28" />
          <SkeletonText lines={2} className="mt-4" />
          <Skeleton className="mt-2 h-48 w-full" />
        </div>
      </div>
    </div>
  );
}
