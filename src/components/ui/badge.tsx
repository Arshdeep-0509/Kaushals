import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';

import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-none border border-transparent px-2.5 py-1 text-[11px] leading-none font-medium tracking-[0.16em] whitespace-nowrap uppercase [&>svg]:pointer-events-none [&>svg]:size-3',
  {
    variants: {
      variant: {
        new: 'bg-ivory text-brown',
        sale: 'bg-sale text-ivory',
        soldout: 'bg-brown text-ivory',
        success: 'bg-success text-ivory',
        outline: 'border-brown bg-transparent text-brown',
      },
    },
    defaultVariants: {
      variant: 'new',
    },
  },
);

function Badge({
  className,
  variant = 'new',
  asChild = false,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span';

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
