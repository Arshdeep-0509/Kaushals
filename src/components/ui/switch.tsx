'use client';

import * as React from 'react';
import { Switch as SwitchPrimitive } from 'radix-ui';

import { cn } from '@/lib/utils';

/*
 * Track sand, brown when on. The brown-soft border keeps the off state visible on ivory
 * (sand alone is ~1.1:1). The ::after pseudo-element extends the hit area to 44px.
 */
function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border p-0.5 after:absolute after:-inset-x-0 after:-inset-y-2.5 after:content-['']",
        'transition-colors duration-(--duration-base) ease-luxe',
        'data-[state=unchecked]:border-brown-soft data-[state=unchecked]:bg-sand',
        'data-[state=checked]:border-brown data-[state=checked]:bg-brown',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          'pointer-events-none block size-[18px] rounded-full bg-white shadow-none ring-0',
          'transition-transform duration-(--duration-base) ease-luxe',
          'data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0',
          'data-[state=unchecked]:border data-[state=unchecked]:border-brown-soft',
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
