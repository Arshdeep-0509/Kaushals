'use client';

import * as React from 'react';
import { LoaderCircle, X } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { createAddress, updateAddress } from '@/app/actions/account';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet';
import type { Address, AddressInput } from '@/lib/account/types';
import { INDIAN_STATES, lookupPin } from '@/lib/india';
import { cn } from '@/lib/utils';
import { toast } from '@/lib/toast';
import {
  CHECKOUT_MESSAGES,
  digitsOnly,
  validatePhone,
  validatePin,
  validateRequired,
} from '@/lib/validation';

type Values = AddressInput & { makeDefault: boolean };

const EMPTY: AddressInput = {
  firstName: '',
  lastName: '',
  phone: '',
  zip: '',
  address1: '',
  address2: '',
  landmark: '',
  city: '',
  state: '',
};

export const formLabel = 'text-[13px] font-normal tracking-normal normal-case text-brown';
/** 16px everywhere (no zoom on iOS), white on the ivory sheet. */
export const formInput = 'bg-white md:text-base';

/** Phone field with a fixed +91. Use inside <FormItem>. */
export function PhoneInput(props: React.ComponentProps<typeof Input>) {
  return (
    <div className="flex">
      <span className="grid h-[52px] place-items-center border border-r-0 border-line bg-sand px-3 text-base text-brown-soft">
        +91
      </span>
      <FormControl>
        <Input
          type="tel"
          autoComplete="tel-national"
          inputMode="numeric"
          maxLength={16}
          {...props}
          className={cn(formInput, 'flex-1')}
        />
      </FormControl>
    </div>
  );
}

/**
 * Add or edit an address: a 480px right sheet from md, full screen on mobile, with the Save
 * button always in view. A known PIN code fills in the city and state. The rules here give
 * instant feedback; the server action validates again with zod.
 */
export function AddressSheet({
  open,
  onOpenChange,
  address,
  isDefault,
  isFirst,
  returnFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null to add a new one. */
  address: Address | null;
  isDefault: boolean;
  /** The first address is always the default. */
  isFirst: boolean;
  returnFocus: (event: Event) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        aria-describedby={undefined}
        onCloseAutoFocus={returnFocus}
        className="w-full max-w-none bg-ivory md:w-[480px]"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-gold-soft pr-2 pl-5 md:h-18 md:pl-7">
          <SheetTitle className="font-display text-[22px] font-normal text-brown md:text-2xl">
            {address ? 'Edit address' : 'Add new address'}
          </SheetTitle>
          <SheetClose className="grid size-11 cursor-pointer place-items-center text-brown transition-colors hover:bg-sand">
            <X className="size-5" strokeWidth={1.4} aria-hidden />
            <span className="sr-only">Close</span>
          </SheetClose>
        </div>
        <AddressForm
          address={address}
          lockDefault={isDefault || isFirst}
          onSaved={() => onOpenChange(false)}
        />
      </SheetContent>
    </Sheet>
  );
}

function AddressForm({
  address,
  lockDefault,
  onSaved,
}: {
  address: Address | null;
  lockDefault: boolean;
  onSaved: () => void;
}) {
  const form = useForm<Values>({
    defaultValues: address
      ? {
          firstName: address.firstName,
          lastName: address.lastName,
          phone: address.phone,
          zip: address.zip,
          address1: address.address1,
          address2: address.address2,
          landmark: address.landmark,
          city: address.city,
          state: address.state,
          makeDefault: lockDefault,
        }
      : { ...EMPTY, makeDefault: lockDefault },
  });
  const saving = form.formState.isSubmitting;

  const onSubmit = async ({ makeDefault, ...input }: Values) => {
    const result = await (
      address ? updateAddress(address.id, input, makeDefault) : createAddress(input, makeDefault)
    ).catch(() => ({ ok: false as const, error: 'Could not save the address. Please try again.' }));
    if (result.ok) {
      onSaved();
      notify(address ? 'Address updated' : 'Address added');
      return;
    }
    toast.error('Could not save the address', result.error);
    if ('fieldErrors' in result) {
      for (const [name, message] of Object.entries(result.fieldErrors ?? {})) {
        if (name in EMPTY) form.setError(name as keyof AddressInput, { message });
      }
    }
    form.setError('root', { message: result.error });
  };

  const text = (
    name: keyof AddressInput,
    label: string,
    props: React.ComponentProps<typeof Input>,
    validate?: (value: string) => string | null,
  ) => (
    <FormField
      control={form.control}
      name={name}
      rules={validate ? { validate: (v) => validate(String(v)) ?? true } : undefined}
      render={({ field }) => (
        <FormItem className="gap-1.5">
          <FormLabel className={formLabel}>{label}</FormLabel>
          <FormControl>
            <Input maxLength={120} {...props} {...field} className={formInput} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5 md:px-7 md:py-6">
          <div className="grid grid-cols-2 items-start gap-3">
            {text(
              'firstName',
              'First name',
              { autoComplete: 'given-name' },
              validateRequired('first name'),
            )}
            {text(
              'lastName',
              'Last name',
              { autoComplete: 'family-name' },
              validateRequired('last name'),
            )}
          </div>
          <FormField
            control={form.control}
            name="phone"
            rules={{ validate: (v) => validatePhone(v) ?? true }}
            render={({ field }) => (
              <FormItem className="gap-1.5">
                <FormLabel className={formLabel}>Phone</FormLabel>
                <PhoneInput {...field} />
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="zip"
            rules={{ validate: (v) => validatePin(v) ?? true }}
            render={({ field }) => (
              <FormItem className="gap-1.5">
                <FormLabel className={formLabel}>PIN code</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="postal-code"
                    inputMode="numeric"
                    maxLength={6}
                    {...field}
                    onChange={(event) => {
                      const pin = digitsOnly(event.target.value).slice(0, 6);
                      field.onChange(pin);
                      const place = lookupPin(pin);
                      if (!place) return;
                      form.setValue('city', place.city, { shouldDirty: true });
                      form.setValue('state', place.state, { shouldDirty: true });
                      form.clearErrors(['city', 'state']);
                    }}
                    className={formInput}
                  />
                </FormControl>
                <FormDescription className="text-xs">
                  City and state fill in from the PIN code.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          {text(
            'address1',
            'Address line 1',
            { autoComplete: 'address-line1' },
            validateRequired('address'),
          )}
          {text('address2', 'Address line 2 / locality', { autoComplete: 'address-line2' })}
          {text('landmark', 'Landmark (optional)', { autoComplete: 'off' })}
          <div className="grid grid-cols-2 items-start gap-3">
            {text('city', 'City', { autoComplete: 'address-level2' }, validateRequired('city'))}
            <FormField
              control={form.control}
              name="state"
              rules={{ validate: (v) => (v ? true : CHECKOUT_MESSAGES.state) }}
              render={({ field }) => (
                <FormItem className="gap-1.5">
                  <FormLabel className={formLabel}>State</FormLabel>
                  <FormControl>
                    <select
                      autoComplete="address-level1"
                      {...field}
                      className="h-[52px] w-full min-w-0 rounded-input border border-line bg-white px-3 text-base text-brown aria-invalid:border-sale"
                    >
                      <option value="">Select</option>
                      {INDIAN_STATES.map((state) => (
                        <option key={state}>{state}</option>
                      ))}
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="makeDefault"
            render={({ field }) => (
              <FormItem className="flex min-h-11 flex-row items-center gap-2.5">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    disabled={lockDefault}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                  />
                </FormControl>
                <FormLabel className={cn(formLabel, 'text-sm')}>Make this my default</FormLabel>
              </FormItem>
            )}
          />
        </div>

        <div className="flex shrink-0 flex-col gap-2.5 border-t border-gold-soft bg-white px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)] md:px-7 md:py-5">
          <p role="alert" className="text-[13px] text-sale empty:hidden">
            {form.formState.errors.root?.message}
          </p>
          <Button
            type="submit"
            size="full"
            aria-disabled={saving || undefined}
            className="h-[52px]"
          >
            {saving ? (
              <LoaderCircle
                className="size-[18px] motion-safe:animate-spin"
                strokeWidth={1.4}
                aria-hidden
              />
            ) : null}
            {saving ? 'Saving…' : 'Save address'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
