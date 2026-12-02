'use client';

import * as React from 'react';
import { ChevronDown, Ticket, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { Cart } from '@/lib/cart/types';
import { cn } from '@/lib/utils';

import { useCart } from './cart-provider';

/**
 * Discount code field + Apply, with applied codes as removable chips (struck through when
 * they do not apply). `collapsible` (mobile): a dashed "Apply discount code" row first.
 */
export function DiscountCodeForm({ cart, collapsible }: { cart: Cart; collapsible?: boolean }) {
  const { applyDiscountCode, removeDiscountCode } = useCart();
  const [open, setOpen] = React.useState(!collapsible || cart.discountCodes.length > 0);
  const [code, setCode] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const id = React.useId();
  const errorId = `${id}-error`;

  const apply = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!code.trim()) {
      setError('Enter a discount code.');
      return;
    }
    setPending(true);
    const result = await applyDiscountCode(code);
    setPending(false);
    if (result?.ok) {
      setCode('');
      setError(null);
    } else {
      setError(result?.error ?? 'We could not apply that code.');
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      {collapsible ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
          className="flex h-14 cursor-pointer items-center gap-3 border border-dashed border-gold-deep bg-white px-4 text-left text-sm font-medium"
        >
          <Ticket className="size-5 text-gold-deep" strokeWidth={1.4} aria-hidden />
          <span className="flex-1">Apply discount code</span>
          <ChevronDown
            className={cn(
              'size-4 transition-transform duration-(--duration-base)',
              open && 'rotate-180',
            )}
            strokeWidth={1.4}
            aria-hidden
          />
        </button>
      ) : (
        <label htmlFor={id} className="text-xs font-medium tracking-[0.2em] uppercase">
          Discount code
        </label>
      )}

      <div id={collapsible ? id : undefined} hidden={!open} className="flex flex-col gap-2.5">
        <form noValidate onSubmit={apply} className="flex gap-2">
          {collapsible ? (
            <label htmlFor={`${id}-input`} className="sr-only">
              Discount code
            </label>
          ) : null}
          <input
            id={collapsible ? `${id}-input` : id}
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setError(null);
            }}
            placeholder="Enter code"
            autoCapitalize="characters"
            autoComplete="off"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className="h-12 min-w-0 flex-1 rounded-input border border-line bg-ivory px-3 text-base text-brown uppercase placeholder:text-placeholder-ink placeholder:normal-case md:h-[46px] md:text-sm"
          />
          <Button
            type="submit"
            variant="outline"
            aria-disabled={pending || undefined}
            className="h-12 px-[18px] md:h-[46px]"
          >
            {pending ? 'Applying…' : 'Apply'}
          </Button>
        </form>
        {error ? (
          <p id={errorId} role="alert" className="text-[13px] text-sale">
            {error}
          </p>
        ) : null}
        {cart.discountCodes.length ? (
          <ul aria-label="Applied codes" className="flex flex-wrap gap-2">
            {cart.discountCodes.map((d) => (
              <li key={d.code}>
                <span
                  className={cn(
                    'inline-flex h-9 items-center gap-1 rounded-pill border pl-3 text-[13px]',
                    d.applicable
                      ? 'border-success/40 bg-success-bg text-success'
                      : 'border-line bg-white text-brown-soft line-through',
                  )}
                >
                  {d.code}
                  {d.applicable ? null : <span className="sr-only"> (does not apply)</span>}
                  <button
                    type="button"
                    onClick={() => void removeDiscountCode(d.code)}
                    aria-label={`Remove code ${d.code}`}
                    className="relative grid size-8 cursor-pointer place-items-center rounded-full no-underline after:absolute after:-inset-1.5 after:content-['']"
                  >
                    <X className="size-3.5" strokeWidth={1.4} aria-hidden />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
