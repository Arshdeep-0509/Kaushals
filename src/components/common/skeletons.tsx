import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/*
 * Shared loading primitives. Every loading.tsx and Suspense fallback is built from these and
 * mirrors the real page's frame per breakpoint, so nothing shifts when the content streams
 * in. Gold-soft pulse, no spinners (spinners live only inside buttons). Wrap a page's
 * skeleton in role="status" with an aria-label; the primitives themselves are aria-hidden.
 */

/** Text lines; the last one is shorter, like a paragraph's last line. */
export function SkeletonText({
  lines = 3,
  className,
  lineClassName,
}: {
  lines?: number;
  className?: string;
  lineClassName?: string;
}) {
  return (
    <div aria-hidden className={cn('flex flex-col gap-2.5', className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          className={cn('h-4', i === lines - 1 && lines > 1 ? 'w-3/5' : 'w-full', lineClassName)}
        />
      ))}
    </div>
  );
}

/** Loading stand-in for ProductCard: 3:4 image, then category, title and price bars. */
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

/**
 * The product gallery, as ProductPage lays it out: one 3:4 image with dots below md, then a
 * 2-up grid of images from lg. Size it with className (the page sets its column width).
 */
export function SkeletonGallery({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('flex flex-col items-center gap-3 lg:grid lg:grid-cols-2 lg:gap-2', className)}
    >
      <Skeleton className="aspect-[3/4] w-full" />
      <Skeleton className="hidden aspect-[3/4] w-full lg:block" />
      <div className="flex gap-1.5 lg:hidden">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="size-1.5 rounded-full" />
        ))}
      </div>
    </div>
  );
}

/** A white card with a gold-soft border: a heading bar, then rows of text. */
export function SkeletonPanel({
  rows = 3,
  className,
  children,
}: {
  rows?: number;
  className?: string;
  /** Replaces the default rows. */
  children?: React.ReactNode;
}) {
  return (
    <div
      aria-hidden
      className={cn('flex flex-col gap-4 border border-gold-soft bg-white p-5 md:p-6', className)}
    >
      <Skeleton className="h-5 w-40" />
      {children ?? <SkeletonText lines={rows} />}
    </div>
  );
}

/** A table: a header row, then rows of cells. Columns past the second hide on mobile. */
export function SkeletonTable({
  rows = 4,
  columns = 4,
  className,
}: {
  rows?: number;
  columns?: number;
  className?: string;
}) {
  const cells = (height: string) =>
    Array.from({ length: columns }, (_, c) => (
      <Skeleton key={c} className={cn(height, 'flex-1', c >= 2 && 'max-md:hidden')} />
    ));
  return (
    <div aria-hidden className={cn('flex flex-col border border-gold-soft bg-white', className)}>
      <div className="flex gap-4 border-b border-gold-soft px-4 py-3.5">{cells('h-3')}</div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-4 border-b border-sand px-4 py-4 last:border-b-0">
          {cells('h-4')}
        </div>
      ))}
    </div>
  );
}

/** The centred page hero (eyebrow, title, intro) used by the static and contact pages. */
export function SkeletonHero({ intro = false }: { intro?: boolean }) {
  return (
    <div
      aria-hidden
      className="flex flex-col items-center gap-4 border-b border-gold-soft bg-white px-5 pt-9 pb-7 md:pt-14 md:pb-10"
    >
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-10 w-72 max-w-full md:h-12 md:w-96" />
      {intro ? <Skeleton className="h-4 w-64 max-w-full" /> : null}
    </div>
  );
}
