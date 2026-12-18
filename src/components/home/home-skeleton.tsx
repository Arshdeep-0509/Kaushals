import { SkeletonCard, SkeletonText } from '@/components/common/skeletons';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/**
 * Home fallback: the full-bleed hero (same heights as HeroCarousel), the mobile category
 * chips, the three category tiles (a rail on mobile) and the New Arrivals rail / grid.
 */
export function HomeSkeleton() {
  return (
    <div role="status" aria-label="Loading the home page">
      <div className="relative h-[min(700px,calc(100svh-2.25rem))] bg-sand md:h-[min(900px,calc(100svh-2.25rem))] lg:h-[min(820px,calc(100svh-2.25rem))]">
        <div className="absolute inset-x-0 bottom-0 container-site flex flex-col gap-3.5 pb-7 md:gap-4.5 md:pb-12 lg:pb-18">
          <Skeleton className="h-3 w-28 bg-ivory/60" />
          <Skeleton className="h-10 w-4/5 max-w-[560px] bg-ivory/60 md:h-14" />
          <Skeleton className="h-[50px] w-40 bg-ivory/60" />
        </div>
      </div>

      <div className="flex gap-2 overflow-hidden border-b border-gold-soft px-5 py-4 md:hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-[38px] w-20 shrink-0 rounded-pill" />
        ))}
      </div>

      <div className="container-site flex flex-col items-center gap-3 pt-12 pb-6 md:pt-18 md:pb-9 lg:pt-24 lg:pb-12">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-64 max-w-full md:h-11" />
      </div>
      <div className="container-site flex gap-3 overflow-hidden max-md:px-5! md:grid md:grid-cols-3 md:gap-4 lg:gap-6">
        {Array.from({ length: 3 }, (_, i) => (
          <div
            key={i}
            className="flex shrink-0 basis-[72%] flex-col items-center gap-3.5 md:basis-auto"
          >
            <Skeleton className="aspect-[3/4] w-full" />
            <Skeleton className="h-5 w-24" />
          </div>
        ))}
      </div>

      <div className="mt-10 bg-white py-11 md:mt-18 md:py-16 lg:mt-24 lg:py-24">
        <div className="container-site mb-6 flex flex-col items-center gap-3 md:mb-9">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-56 md:h-11" />
          <SkeletonText lines={1} className="w-64 max-w-full" />
        </div>
        <div className="container-site flex gap-3 overflow-hidden max-lg:px-5! md:gap-4 md:max-lg:px-8! lg:grid lg:grid-cols-4 lg:gap-x-6">
          {Array.from({ length: 4 }, (_, i) => (
            <SkeletonCard
              key={i}
              className={cn('shrink-0 basis-[60%] md:basis-[36%] lg:basis-auto')}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
