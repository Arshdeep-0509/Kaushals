import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';

import { cn } from '@/lib/utils';

/*
 * Focus uses the global gold :focus-visible outline from globals.css.
 * Every size keeps a 44px minimum touch target.
 */
const buttonVariants = cva(
  [
    'inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-none whitespace-nowrap',
    'text-label transition-[color,background-color,border-color,scale] duration-(--duration-fast) ease-luxe motion-safe:active:scale-[0.98]',
    'disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  ],
  {
    variants: {
      variant: {
        default: 'bg-brown text-ivory hover:bg-ink hover:text-ivory',
        outline: 'border border-brown bg-transparent text-brown hover:bg-brown hover:text-ivory',
        ivory: 'bg-ivory text-brown hover:bg-white hover:text-brown',
        ghost: 'bg-transparent text-brown hover:bg-sand hover:text-brown',
        link: 'bg-transparent text-brown underline-offset-[6px] decoration-gold decoration-1 hover:text-brown hover:underline',
        icon: 'bg-transparent text-brown hover:bg-sand hover:text-brown',
      },
      size: {
        // Three heights only: 44 (compact, inline), 52 (every page action), 56 (hero / buy).
        sm: 'h-11 px-4',
        default: 'h-13 px-7',
        lg: 'h-14 px-9',
        full: 'h-13 w-full px-7',
      },
    },
    compoundVariants: [
      // Link: no box, just the label. min-h-11 keeps the tap target.
      { variant: 'link', class: 'h-auto px-0' },
      // Icon: always a 44px square with the icon centred.
      { variant: 'icon', class: 'size-11 p-0' },
    ],
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    /** Render the child element (e.g. next/link) with button styles. */
    asChild?: boolean;
  };

/**
 * @example
 * <Button>Add to bag</Button>
 * <Button asChild variant="outline"><Link href="/shop">Shop now</Link></Button>
 */
function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  type,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      // Plain buttons default to type="button" so they never submit a form by accident.
      type={asChild ? type : (type ?? 'button')}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants, type ButtonProps };
