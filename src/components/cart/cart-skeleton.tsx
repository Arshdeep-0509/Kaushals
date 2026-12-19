import { OwnMobileHeader } from '@/components/layout/own-mobile-header';
import { Skeleton } from '@/components/ui/skeleton';

/** Bag page skeleton for each breakpoint: lines beside a summary card (md+), stacked on mobile. */
export function CartSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading your bag"
      className="md:container-site md:pt-10 lg:pt-12"
    >
      {/* The page brings its own mobile header: hide the site's from the first paint. */}
      <OwnMobileHeader />
      <Skeleton className="h-14 w-full md:hidden" />
      <Skeleton className="hidden h-11 w-56 md:block" />
      <Skeleton className="mt-3 mb-8 hidden h-4 w-20 md:block" />
      <div className="md:grid md:grid-cols-[minmax(0,1fr)_300px] md:gap-8 lg:flex lg:gap-12">
        <div className="flex flex-col gap-6 px-4 pt-4 md:px-0 md:pt-0 lg:flex-[999_1_560px]">
          <Skeleton className="hidden h-16 w-full md:block" />
          {[0, 1].map((i) => (
            <div key={i} className="flex gap-4 md:gap-6">
              <Skeleton className="aspect-[3/4] w-24 shrink-0 md:w-[120px] lg:w-[140px]" />
              <div className="flex flex-1 flex-col gap-2.5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="mt-auto h-11 w-40" />
              </div>
            </div>
          ))}
        </div>
        <Skeleton className="mx-4 mt-6 h-80 md:mx-0 md:mt-0 lg:max-w-[420px] lg:flex-[1_1_340px]" />
      </div>
    </div>
  );
}
