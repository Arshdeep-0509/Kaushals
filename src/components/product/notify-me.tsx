'use client';

import * as React from 'react';
import { Check } from 'lucide-react';

import { requestBackInStock } from '@/app/actions/back-in-stock';
import { Button } from '@/components/ui/button';
import { toast } from '@/lib/toast';
import { validateEmail } from '@/lib/validation';
import { cn } from '@/lib/utils';

type NotifyMeProps = {
  handle: string;
  variantId: string;
  size: string;
  /** Prefill for signed-in shoppers. */
  defaultEmail?: string;
  /** Stack the field and button (mobile sheet) instead of one row. */
  stacked?: boolean;
  className?: string;
};

/**
 * Back-in-stock form for a sold-out size: "XL is sold out. We’ll email you when it’s back.",
 * email and an outline "Notify me". Client check for instant feedback; the server action
 * (zod) is the real gate. On success: "We’ll let you know." in the success colour.
 */
export function NotifyMe({
  handle,
  variantId,
  size,
  defaultEmail = '',
  stacked,
  className,
}: NotifyMeProps) {
  const [email, setEmail] = React.useState(defaultEmail);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const id = React.useId();
  const errorId = `${id}-error`;

  // A different size starts over.
  const [forVariant, setForVariant] = React.useState(variantId);
  if (forVariant !== variantId) {
    setForVariant(variantId);
    setDone(false);
    setError(null);
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const value = email.trim();
    const problem = validateEmail(value);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await requestBackInStock(handle, variantId, value).catch(() => ({
        ok: false as const,
        error: 'Please try again in a moment.',
      }));
      if (result.ok) {
        setDone(true);
      } else {
        setError(result.error);
        toast.error('We couldn’t save your request', result.error);
      }
    });
  };

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <p className="text-sm md:text-[15px]">{size} is sold out. We’ll email you when it’s back.</p>
      {done ? (
        <p role="status" className="flex items-center gap-2 text-[15px] font-medium text-success">
          <Check className="size-[18px]" strokeWidth={1.4} aria-hidden />
          We’ll let you know.
        </p>
      ) : (
        <form noValidate onSubmit={submit} className={cn('flex gap-2', stacked && 'flex-col')}>
          <label htmlFor={id} className="sr-only">
            Email for restock alert
          </label>
          <input
            id={id}
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="Your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={cn(
              'h-[50px] min-w-0 flex-1 rounded-input border border-line bg-white px-3.5 text-base text-brown placeholder:text-placeholder-ink',
              // Stacked: a column flex-basis of 0 would collapse the field.
              stacked && 'basis-auto',
            )}
          />
          <Button
            type="submit"
            variant="outline"
            aria-disabled={pending || undefined}
            className={cn('h-[50px] px-[22px]', stacked && 'h-[52px] w-full')}
          >
            {pending ? 'Sending…' : 'Notify me'}
          </Button>
        </form>
      )}
      {error ? (
        <p id={errorId} role="alert" className="text-[13px] text-sale">
          {error}
        </p>
      ) : null}
    </div>
  );
}
