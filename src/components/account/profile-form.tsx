'use client';

import * as React from 'react';
import { LoaderCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { updateProfile } from '@/app/actions/account';
import { useSignOut } from '@/components/auth/use-sign-out';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import { Switch } from '@/components/ui/switch';
import type { Customer } from '@/lib/account/types';
import { useSession } from '@/lib/auth/session-provider';
import { cn } from '@/lib/utils';
import { validatePhone, validateRequired } from '@/lib/validation';

import { accountCard } from './account-parts';
import { formInput, formLabel, PhoneInput } from './address-form';
import { FormAlert } from '@/components/ui/form-alert';
import { toast } from '@/lib/toast';

const card = cn(accountCard, 'max-w-[640px] p-[18px] text-brown md:p-6 lg:p-8');
const cardTitle = 'font-display text-xl';
const RETRY = { ok: false as const, error: 'Please try again.', fieldErrors: undefined };

type Values = Pick<Customer, 'firstName' | 'lastName' | 'phone'>;

/** Name and phone. Save stays disabled until something changes. Email is the sign-in. */
function DetailsForm({ customer }: { customer: Customer }) {
  const { setSession } = useSession();
  const saved: Values = {
    firstName: customer.firstName,
    lastName: customer.lastName,
    phone: customer.phone,
  };
  const form = useForm<Values>({ defaultValues: saved });
  const { isDirty, isSubmitting } = form.formState;

  const [serverError, setServerError] = React.useState<string | null>(null);

  const onSubmit = async (values: Values) => {
    setServerError(null);
    const result = await updateProfile(values).catch(() => RETRY);
    if (result.ok) {
      setSession(result.session); // "Hello, …" in the menus
      form.reset(values);
      notify('Profile updated');
      return;
    }
    for (const [name, message] of Object.entries(result.fieldErrors ?? {})) {
      if (name in saved) form.setError(name as keyof Values, { message });
    }
    setServerError(`Your profile was not saved. ${result.error}`);
    toast.error('Could not save your profile', result.error);
  };

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn(card, 'flex flex-col gap-4')}
      >
        <h2 className={cardTitle}>Your details</h2>
        <div className="grid items-start gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="firstName"
            rules={{ validate: (v) => validateRequired('first name')(v) ?? true }}
            render={({ field }) => (
              <FormItem className="gap-1.5">
                <FormLabel className={formLabel}>First name</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="given-name"
                    maxLength={40}
                    {...field}
                    className={formInput}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lastName"
            render={({ field }) => (
              <FormItem className="gap-1.5">
                <FormLabel className={formLabel}>Last name</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="family-name"
                    maxLength={120}
                    {...field}
                    className={formInput}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="profile-email" className={formLabel}>
            Email
          </label>
          <Input
            id="profile-email"
            type="email"
            value={customer.email}
            readOnly
            aria-describedby="profile-email-note"
            className="bg-sand md:text-base"
          />
          <p id="profile-email-note" className="text-xs text-brown-soft">
            Email is your sign-in
          </p>
        </div>
        <FormField
          control={form.control}
          name="phone"
          rules={{ validate: (v) => (v.trim() ? (validatePhone(v) ?? true) : true) }}
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <FormLabel className={formLabel}>Phone</FormLabel>
              <PhoneInput {...field} />
              <FormDescription className="text-xs">For delivery updates.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormAlert message={serverError} />
        <Button
          type="submit"
          disabled={!isDirty || isSubmitting}
          aria-busy={isSubmitting || undefined}
          className="mt-1 h-[52px] px-9 max-md:w-full md:self-start"
        >
          {isSubmitting ? (
            <LoaderCircle
              className="size-[18px] motion-safe:animate-spin"
              strokeWidth={1.4}
              aria-hidden
            />
          ) : null}
          Save changes
        </Button>
      </form>
    </Form>
  );
}

type Preference = 'acceptsMarketing' | 'whatsappUpdates';

const PREFERENCES: { key: Preference; label: string }[] = [
  { key: 'acceptsMarketing', label: 'Email me about new collections and private sales' },
  { key: 'whatsappUpdates', label: 'WhatsApp updates on my orders' },
];

/** Saved as soon as they are switched; a refused change switches back. */
function Preferences({ customer }: { customer: Customer }) {
  const id = React.useId();
  const [values, setValue] = React.useOptimistic(
    { acceptsMarketing: customer.acceptsMarketing, whatsappUpdates: customer.whatsappUpdates },
    (current, change: Partial<Record<Preference, boolean>>) => ({ ...current, ...change }),
  );
  const [, startTransition] = React.useTransition();
  const [failed, setFailed] = React.useState<string | null>(null);

  const toggle = (key: Preference, checked: boolean) =>
    startTransition(async () => {
      setFailed(null);
      setValue({ [key]: checked });
      const result = await updateProfile({ [key]: checked }).catch(() => RETRY);
      if (result.ok) notify('Preferences saved');
      else {
        setFailed(`Not saved. ${result.error}`);
        toast.error('Could not save your preferences', result.error);
      }
    });

  return (
    <section aria-labelledby={`${id}-title`} className={cn(card, 'flex flex-col gap-2')}>
      <h2 id={`${id}-title`} className={cardTitle}>
        Marketing preferences
      </h2>
      {PREFERENCES.map(({ key, label }) => (
        <div key={key} className="flex min-h-13 items-center justify-between gap-5">
          <label htmlFor={`${id}-${key}`} className="cursor-pointer py-2 text-[15px]">
            {label}
          </label>
          <Switch
            id={`${id}-${key}`}
            checked={values[key]}
            onCheckedChange={(checked) => toggle(key, checked)}
          />
        </div>
      ))}
      <FormAlert message={failed} />
    </section>
  );
}

/**
 * Mock: it can only sign out this browser, because mock sessions live in the cookie alone.
 * Shopify: the Customer Account API's logout ends the customer's sessions everywhere.
 */
function SignOutEverywhere() {
  const { signOut, pending } = useSignOut();
  return (
    <section aria-labelledby="profile-security" className={cn(card, 'flex flex-col gap-3')}>
      <h2 id="profile-security" className={cardTitle}>
        Security
      </h2>
      <p className="text-[15px] text-brown-soft">
        Used a shared or lost device? Sign out, then sign in again with a new code.
      </p>
      <Button
        variant="outline"
        onClick={signOut}
        disabled={pending}
        aria-busy={pending || undefined}
        className="h-12 px-6 max-md:w-full md:self-start"
      >
        Sign out of all devices
      </Button>
    </section>
  );
}

export function ProfileSettings({ customer }: { customer: Customer }) {
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <DetailsForm customer={customer} />
      <Preferences customer={customer} />
      <SignOutEverywhere />
    </div>
  );
}
