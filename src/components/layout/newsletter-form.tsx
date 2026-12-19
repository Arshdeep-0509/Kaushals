'use client';

import * as React from 'react';
import { ArrowRight } from 'lucide-react';
import { notify } from '@/components/ui/notify';
import { subscribeToNewsletter } from '@/app/actions/newsletter';
import { validateEmail } from '@/lib/validation';
import { cn } from '@/lib/utils';
import { toast } from '@/lib/toast';
import { track } from '@/lib/analytics';

type NewsletterFormProps = {
  id: string;
  label: string;
  /**
   * underline: desktop footer. boxed: mobile footer (bordered field + ivory square button).
   * light: on ivory pages (white field, brown square button), e.g. an empty collection.
   */
  variant: 'underline' | 'boxed' | 'light';
  labelClassName?: string;
};

/** Footer newsletter signup. Submission is stubbed until the email provider is chosen. */
export function NewsletterForm({ id, label, variant, labelClassName }: NewsletterFormProps) {
  const [email, setEmail] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const errorId = `${id}-error`;

  const [pending, setPending] = React.useState(false);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    // Light client check for instant feedback; the server action is the real (zod) gate.
    const value = email.trim();
    const problem = validateEmail(value);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setPending(true);
    const result = await subscribeToNewsletter(value).catch(() => ({
      ok: false as const,
      error: 'Please try again in a moment.',
    }));
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      toast.error('You’re not subscribed yet', result.error);
      return;
    }
    track('generate_lead', { lead_source: 'newsletter' });
    setEmail('');
    notify('Thank you — you’re on the list.', { description: 'Look out for our next collection.' });
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-2.5">
      <label htmlFor={id} className={labelClassName}>
        {label}
      </label>
      <div
        className={cn(
          'flex',
          variant === 'underline' && 'border-b border-ivory/60',
          variant === 'boxed' && 'border border-ivory/60',
          variant === 'light' && 'border border-line bg-white',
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
            'min-w-0 flex-1 border-0 bg-transparent focus-visible:outline-gold',
            variant === 'light'
              ? 'text-brown placeholder:text-placeholder-ink'
              : 'text-ivory placeholder:text-ivory/70',
            variant === 'underline' ? 'py-3 text-base md:text-sm' : 'h-13 px-3.5 text-base',
          )}
        />
        <button
          type="submit"
          aria-label="Subscribe"
          disabled={pending}
          className={cn(
            'grid shrink-0 cursor-pointer place-items-center focus-visible:outline-gold',
            variant === 'underline' && 'size-11 text-ivory hover:text-gold',
            variant === 'boxed' && 'h-13 w-13 bg-ivory text-brown hover:bg-white',
            variant === 'light' && 'h-13 w-13 bg-brown text-ivory hover:bg-ink',
          )}
        >
          <ArrowRight className="size-5" strokeWidth={1.4} aria-hidden />
        </button>
      </div>
      {error ? (
        <p
          id={errorId}
          className={cn('text-small', variant === 'light' ? 'text-sale' : 'text-gold-soft')}
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </form>
  );
}
