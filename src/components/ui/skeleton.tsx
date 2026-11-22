import * as React from 'react';

import { cn } from '@/lib/utils';

/** Gold-soft block with a slow 1.6s pulse; static when the user prefers reduced motion. */
function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn(
        'animate-skeleton rounded-none bg-gold-soft motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
