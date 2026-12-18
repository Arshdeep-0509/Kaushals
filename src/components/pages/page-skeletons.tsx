import { SkeletonHero, SkeletonPanel, SkeletonText } from '@/components/common/skeletons';
import { Skeleton } from '@/components/ui/skeleton';

/** Static page fallback: the hero, then the help sidebar (lg) beside the body column. */
export function ContentPageSkeleton() {
  return (
    <div role="status" aria-label="Loading page">
      <SkeletonHero />
      <div className="lg:container-site lg:flex lg:max-w-[1200px] lg:items-start lg:gap-12 lg:pt-14 lg:pb-24">
        <div aria-hidden className="hidden w-[240px] shrink-0 flex-col gap-3 lg:flex">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-5 w-40" />
          ))}
        </div>
        <div className="flex flex-col gap-8 px-5 pt-6 pb-10 md:mx-auto md:max-w-[680px] md:px-0 md:pt-10 md:pb-16 lg:m-0 lg:max-w-none lg:min-w-0 lg:flex-1 lg:p-0">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex flex-col gap-4">
              <Skeleton className="h-7 w-56" />
              <SkeletonText lines={4} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The contact form card: heading, the 2-column fields, topic, message and send button. */
export function ContactFormSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading the form"
      className="flex flex-col gap-5 md:border md:border-gold-soft md:bg-white md:p-8 lg:p-10"
    >
      <Skeleton className="h-8 w-56" />
      <div className="grid gap-5 md:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[72px]" />
        ))}
      </div>
      <Skeleton className="h-[72px]" />
      <Skeleton className="h-44" />
      <Skeleton className="h-[54px]" />
    </div>
  );
}

/** Contact page fallback: hero, the three contact options, the form and the studio card. */
export function ContactSkeleton() {
  return (
    <div role="status" aria-label="Loading contact page">
      <SkeletonHero intro />
      <div className="container-site flex flex-col gap-5 pt-5 pb-8 md:gap-7 md:pt-10 md:pb-16 lg:grid lg:max-w-[1200px] lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-3.5 lg:pt-16 lg:pb-24">
        <div aria-hidden className="grid grid-cols-3 gap-2 md:gap-3 lg:grid-cols-1 lg:gap-3.5">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[92px] lg:h-[84px]" />
          ))}
        </div>
        <div aria-hidden className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <ContactFormSkeleton />
        </div>
        <SkeletonPanel rows={3} className="lg:col-start-1 lg:row-start-2" />
      </div>
    </div>
  );
}
