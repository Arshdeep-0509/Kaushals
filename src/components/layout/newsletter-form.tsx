'use client';

import * as React from 'react';
import { ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';

import { cn } from '@/lib/utils';

const emailSchema = z.email();

type NewsletterFormProps = {
  id: string;
  label: string;
  /** underline: desktop footer. boxed: mobile footer (bordered field + ivory square button). */
  variant: 'underline' | 'boxed';
  labelClassName?: string;
};

/** Footer newsletter signup. Submission is stubbed until the email provider is chosen. */
export function NewsletterForm({ id, label, variant, labelClassName }: NewsletterFormProps) {
  const [email, setEmail] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const errorId = `${id}-error`;

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!emailSchema.safeParse(email.trim()).success) {
      setError('Enter a valid email address.');
      return;
    }
    setError(null);
    setEmail('');
    toast('Thank you for subscribing', { description: 'Look out for our next collection.' });
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-2.5">
      <label htmlFor={id} className={labelClassName}>
        {label}
      </label>
      <div
        className={cn(
          'flex',
          variant === 'underline' ? 'border-b border-ivory/60' : 'border border-ivory/60',
        )}
      >
        <input
          id={id}
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="Email address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'min-w-0 flex-1 border-0 bg-transparent text-ivory placeholder:text-ivory/70 focus-visible:outline-gold',
            variant === 'underline' ? 'py-3 text-base md:text-sm' : 'h-[50px] px-3.5 text-base',
          )}
        />
        <button
          type="submit"
          aria-label="Subscribe"
          className={cn(
            'grid shrink-0 cursor-pointer place-items-center focus-visible:outline-gold',
            variant === 'underline'
              ? 'size-11 text-ivory hover:text-gold'
              : 'h-[50px] w-13 bg-ivory text-brown hover:bg-white',
          )}
        >
          <ArrowRight className="size-5" strokeWidth={1.4} aria-hidden />
        </button>
      </div>
      {error ? (
        <p id={errorId} className="text-small text-gold-soft" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
