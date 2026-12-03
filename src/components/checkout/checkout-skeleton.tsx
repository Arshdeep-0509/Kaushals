import { Skeleton } from '@/components/ui/skeleton';

export function CheckoutSkeleton() {
  return (
    <div role="status" aria-label="Loading checkout">
      <Skeleton className="h-14 w-full md:h-[60px] lg:hidden" />
      <div className="mx-auto max-w-[600px] lg:flex lg:max-w-[1200px]">
        <div className="flex flex-col gap-4 px-5 pt-6 md:px-0 md:pt-8 lg:flex-[999_1_520px] lg:px-12 lg:pt-10">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-[52px] w-full" />
          <Skeleton className="mt-6 h-7 w-32" />
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-[52px] w-full" />
          ))}
        </div>
        <Skeleton className="hidden min-h-[480px] lg:block lg:flex-[1_1_360px]" />
      </div>
    </div>
  );
}
