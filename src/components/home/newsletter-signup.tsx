'use client';

import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { subscribeToNewsletter } from '@/app/actions/newsletter';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { validateEmail } from '@/lib/validation';
import { track } from '@/lib/analytics';
import { toast } from '@/lib/toast';

type NewsletterInput = { email: string };

/**
 * Home newsletter form. Mobile: stacked full-width field and button. md+: side by side.
 * Errors render under the field (linked via aria-describedby by FormControl).
 */
export function NewsletterSignup() {
  const [done, setDone] = React.useState(false);
  // Client rules are a fast first pass; the server action re-validates with zod.
  const form = useForm<NewsletterInput>({ defaultValues: { email: '' } });
  const pending = form.formState.isSubmitting;

  const onSubmit = async ({ email }: NewsletterInput) => {
    setDone(false);
    const result = await subscribeToNewsletter(email.trim()).catch(() => ({
      ok: false as const,
      error: 'Please try again in a moment.',
    }));
    if (result.ok) {
      track('generate_lead', { lead_source: 'newsletter' });
      setDone(true);
      form.reset();
    } else {
      form.setError('email', { message: result.error });
      toast.error('You’re not subscribed yet', result.error);
    }
  };

  return (
    <Form {...form}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="mt-1.5 w-full md:mt-2">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:gap-2.5 lg:gap-3">
          <FormField
            control={form.control}
            name="email"
            rules={{ validate: (value) => validateEmail(value) ?? true }}
            render={({ field }) => (
              <FormItem className="min-w-0 flex-1 gap-1.5 text-left">
                <FormLabel className="sr-only">Email address</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="Your email address"
                    className="bg-ivory md:text-base lg:text-15"
                    {...field}
                    onChange={(event) => {
                      if (done) setDone(false);
                      field.onChange(event);
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            type="submit"
            disabled={pending}
            aria-disabled={pending}
            className="h-13 w-full md:w-auto md:px-7 lg:px-[34px]"
          >
            {pending ? (
              <>
                <Loader2 className="animate-spin" strokeWidth={1.4} aria-hidden />
                Subscribing…
              </>
            ) : (
              'Subscribe'
            )}
          </Button>
        </div>
        <p role="status" className="mt-3 min-h-[1.5em] text-small text-success">
          {done ? 'Thank you — you’re on the list.' : ''}
        </p>
      </form>
    </Form>
  );
}
