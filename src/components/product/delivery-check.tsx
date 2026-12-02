'use client';

import * as React from 'react';

/**
 * PIN code check (placeholder until a serviceability API is chosen): validates 6 digits
 * and answers with placeholder text. On mobile it also lists the delivery promises.
 */
export function DeliveryCheck() {
  const [pin, setPin] = React.useState('');
  const [message, setMessage] = React.useState<{ ok: boolean; text: string } | null>(null);
  const id = React.useId();
  const messageId = `${id}-message`;

  const check = (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(
      /^\d{6}$/.test(pin)
        ? { ok: true, text: 'Delivery by [DD Mon] · COD available' }
        : { ok: false, text: 'Enter a 6-digit PIN code.' },
    );
  };

  return (
    <form
      noValidate
      onSubmit={check}
      className="flex flex-col gap-2 border border-gold-soft bg-white p-3.5 md:gap-2.5 md:p-4"
    >
      <label
        htmlFor={id}
        className="text-xs font-medium tracking-[0.18em] uppercase md:tracking-[0.2em]"
      >
        Check delivery{' '}
        <span className="font-normal tracking-normal text-brown-soft normal-case">
          (later phase)
        </span>
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          placeholder="Enter PIN code"
          value={pin}
          onChange={(event) => {
            setPin(event.target.value.replace(/\D/g, '').slice(0, 6));
            setMessage(null);
          }}
          aria-invalid={message && !message.ok ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className="h-[46px] min-w-0 flex-1 rounded-input border border-line bg-ivory px-3 text-base text-brown placeholder:text-placeholder-ink"
        />
        <button
          type="submit"
          className="h-[46px] min-w-11 cursor-pointer px-4 text-[13px] font-medium tracking-[0.16em] text-brown uppercase hover:text-ink"
        >
          Check
        </button>
      </div>
      <p
        id={messageId}
        aria-live="polite"
        className={message?.ok ? 'text-[13px] text-success' : 'text-[13px] text-sale empty:hidden'}
      >
        {message?.text ?? ''}
      </p>
      <ul className="flex flex-col gap-1.5 pt-1 text-[13px] text-brown-soft md:hidden">
        <li>Free delivery above ₹[AMOUNT]</li>
        <li>Easy [X]-day returns &amp; exchanges</li>
        <li>Cash on delivery available</li>
      </ul>
    </form>
  );
}
