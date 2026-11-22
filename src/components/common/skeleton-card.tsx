import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** Loading stand-in for ProductCard. Wrap a set in role="status" with a label. */
export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('flex flex-col gap-3.5', className)}>
      <Skeleton className="aspect-[3/4] w-full" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-[40%]" />
        <Skeleton className="h-4 w-[85%]" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}
