import * as React from 'react';

import { cn } from '@/lib/utils';

/** Shared field styles for Input, Textarea and SelectTrigger. 16px on mobile prevents iOS zoom. */
export const fieldClasses = [
  'w-full min-w-0 rounded-input border border-input bg-white px-4 text-brown shadow-none',
  'text-base md:text-[15px]',
  'placeholder:text-brown-soft',
  'transition-colors duration-(--duration-fast) ease-luxe',
  'focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring',
  'disabled:cursor-not-allowed disabled:opacity-50',
  'aria-invalid:border-destructive',
].join(' ');

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        fieldClasses,
        'h-[52px] py-0',
        'file:inline-flex file:h-full file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-brown',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
