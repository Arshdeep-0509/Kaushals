'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Lock } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { placeOrder } from '@/app/actions/checkout';
import { useCart } from '@/components/cart/cart-provider';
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useIsMobile } from '@/hooks/use-media-query';
import { loginHref } from '@/lib/auth/next-path';
import type { Cart } from '@/lib/cart/types';
import { ROUTES } from '@/lib/constants';
import { INDIAN_STATES, lookupPin } from '@/lib/india';
import { cn, formatINR } from '@/lib/utils';
import { FormAlert } from '@/components/ui/form-alert';
import { toast } from '@/lib/toast';
import {
  CHECKOUT_MESSAGES,
  digitsOnly,
  normaliseMobile,
  validateContact,
  validatePhone,
  validatePin,
  validateRequired,
} from '@/lib/validation';

/** Minimum "processing" time, so the state reads as deliberate rather than a flash. */
const PROCESSING_MS = 1200;

type Values = {
  contact: string;
  marketing: boolean;
  fullName: string;
  firstName: string;
  lastName: string;
  pin: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  phone: string;
  payment: 'online' | 'cod';
};

const DEFAULTS: Values = {
  contact: '',
  marketing: true,
  fullName: '',
  firstName: '',
  lastName: '',
  pin: '',
  address1: '',
  address2: '',
  city: '',
  state: '',
  phone: '',
  payment: 'online',
};

const sectionTitle = 'font-display text-[22px] text-brown lg:text-2xl';
const label = 'text-[13px] font-normal tracking-normal normal-case text-brown';
const card =
  'flex min-h-14 cursor-pointer items-center gap-3 border border-line bg-white px-4 py-3 text-sm has-[[data-state=checked]]:border-brown has-[[data-state=checked]]:bg-ivory';

const POLICIES = [
  { label: 'Refund policy', href: ROUTES.page('returns') },
  { label: 'Shipping', href: ROUTES.page('shipping') },
  { label: 'Privacy policy', href: ROUTES.page('privacy') },
  { label: 'Terms of service', href: ROUTES.page('terms') },
];

/** Server field names -> form field names (mobile uses one "Full name" field). */
const serverField = (key: string, mobile: boolean): keyof Values | null => {
  if (key === 'firstName' || key === 'lastName') return mobile ? 'fullName' : (key as keyof Values);
  return key in DEFAULTS ? (key as keyof Values) : null;
};

/**
 * Checkout preview form: Contact, Delivery, Shipping method, Payment, Pay now. Client rules
 * (lib/validation) give instant feedback; placeOrder re-validates with zod on the server.
 */
export function CheckoutForm({
  cart,
  email,
}: {
  cart: Cart;
  /** Signed-in shopper's email: prefills Contact and hides "Sign in". */
  email?: string;
}) {
  const router = useRouter();
  const { reset } = useCart();
  const isMobile = useIsMobile();
  const [processing, setProcessing] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const form = useForm<Values>({
    defaultValues: { ...DEFAULTS, contact: email ?? '' },
    shouldUnregister: true,
  });

  // Back from signing in, the router shows this same form again (with anything already
  // typed), so the default above is not enough.
  React.useEffect(() => {
    if (email && !form.getValues('contact')) form.setValue('contact', email);
  }, [email, form]);

  const onSubmit = async (values: Values) => {
    const [first = '', ...rest] = isMobile ? values.fullName.trim().split(/\s+/) : [];
    const payload = {
      contact: values.contact.trim(),
      marketing: values.marketing,
      firstName: isMobile ? first : values.firstName.trim(),
      lastName: isMobile ? rest.join(' ') : values.lastName.trim(),
      pin: values.pin.trim(),
      address1: values.address1.trim(),
      address2: values.address2.trim(),
      city: values.city.trim(),
      state: values.state,
      phone: normaliseMobile(values.phone),
      payment: values.payment,
    };
    setProcessing(true);
    setServerError(null);
    const [result] = await Promise.all([
      placeOrder(payload).catch(() => ({
        ok: false as const,
        error: 'We couldn’t reach our checkout. Please try again.',
        fieldErrors: undefined,
      })),
      new Promise((resolve) => window.setTimeout(resolve, PROCESSING_MS)),
    ]);
    if (result.ok) {
      reset();
      router.push(`${ROUTES.thankYou}?order=${encodeURIComponent(result.orderId)}`);
      return;
    }
    setProcessing(false);
    for (const [key, message] of Object.entries(result.fieldErrors ?? {})) {
      const name = serverField(key, isMobile);
      if (name) form.setError(name, { message });
    }
    setServerError(result.error);
    toast.error('Your order was not placed', result.error);
  };

  const field = (name: keyof Values, text: string, input: React.ReactNode, hint?: string) => (
    <FormItem className="gap-1.5">
      <FormLabel className={label}>{text}</FormLabel>
      {input}
      {hint ? <FormDescription className="text-xs">{hint}</FormDescription> : null}
      <FormMessage />
    </FormItem>
  );

  return (
    <Form {...form}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-8">
        {/* Mobile: express checkout, as Shopify shows it. */}
        <div className="flex flex-col gap-4 md:hidden">
          <p className="text-center text-xs tracking-[0.2em] text-brown-soft uppercase">
            Express checkout
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {['[Wallet 1]', '[Wallet 2]'].map((wallet) => (
              <Button
                key={wallet}
                type="button"
                variant="outline"
                onClick={() => notify('Express checkout appears on Shopify’s checkout.')}
                className="h-12 tracking-normal normal-case"
              >
                {wallet}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-xs text-brown-soft" aria-hidden>
            <span className="h-px flex-1 bg-gold-soft" />
            OR
            <span className="h-px flex-1 bg-gold-soft" />
          </div>
        </div>

        <section aria-labelledby="co-contact" className="flex flex-col gap-3.5">
          <div className="flex items-baseline justify-between">
            <h2 id="co-contact" className={sectionTitle}>
              Contact
            </h2>
            {email ? null : (
              <Link
                href={loginHref(ROUTES.checkout)}
                className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
              >
                Sign in
              </Link>
            )}
          </div>
          <FormField
            control={form.control}
            name="contact"
            rules={{ validate: (v) => validateContact(v) ?? true }}
            render={({ field: f }) =>
              field(
                'contact',
                'Email or mobile number',
                <FormControl>
                  <Input autoComplete="email" inputMode="email" className="bg-white" {...f} />
                </FormControl>,
              )
            }
          />
          <FormField
            control={form.control}
            name="marketing"
            render={({ field: f }) => (
              <FormItem className="flex min-h-11 flex-row items-center gap-2.5">
                <FormControl>
                  <Checkbox checked={f.value} onCheckedChange={(v) => f.onChange(v === true)} />
                </FormControl>
                <FormLabel className={cn(label, 'text-sm')}>
                  Email me with news and offers
                </FormLabel>
              </FormItem>
            )}
          />
        </section>

        <section aria-labelledby="co-delivery" className="flex flex-col gap-3.5">
          <h2 id="co-delivery" className={sectionTitle}>
            Delivery
          </h2>
          <FormItem className="gap-1.5">
            <label htmlFor="co-country" className={label}>
              Country / Region
            </label>
            <select
              id="co-country"
              autoComplete="country-name"
              defaultValue="India"
              className="h-[52px] rounded-input border border-line bg-white px-3 text-base text-brown"
            >
              <option>India</option>
            </select>
          </FormItem>

          {isMobile ? (
            <FormField
              control={form.control}
              name="fullName"
              rules={{ validate: (v) => validateRequired('full name')(v) ?? true }}
              render={({ field: f }) =>
                field(
                  'fullName',
                  'Full name',
                  <FormControl>
                    <Input autoComplete="name" className="bg-white" {...f} />
                  </FormControl>,
                )
              }
            />
          ) : (
            <div className="grid grid-cols-2 items-start gap-3">
              <FormField
                control={form.control}
                name="firstName"
                rules={{ validate: (v) => validateRequired('first name')(v) ?? true }}
                render={({ field: f }) =>
                  field(
                    'firstName',
                    'First name',
                    <FormControl>
                      <Input autoComplete="given-name" className="bg-white" {...f} />
                    </FormControl>,
                  )
                }
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field: f }) =>
                  field(
                    'lastName',
                    'Last name',
                    <FormControl>
                      <Input autoComplete="family-name" className="bg-white" {...f} />
                    </FormControl>,
                  )
                }
              />
            </div>
          )}

          <FormField
            control={form.control}
            name="pin"
            rules={{ validate: (v) => validatePin(v) ?? true }}
            render={({ field: f }) =>
              field(
                'pin',
                'PIN code',
                <FormControl>
                  <Input
                    autoComplete="postal-code"
                    inputMode="numeric"
                    maxLength={6}
                    className="bg-white"
                    {...f}
                    onChange={(event) => {
                      const pin = digitsOnly(event.target.value).slice(0, 6);
                      f.onChange(pin);
                      const place = pin.length === 6 ? lookupPin(pin) : null;
                      if (place) {
                        form.setValue('city', place.city, { shouldValidate: true });
                        form.setValue('state', place.state, { shouldValidate: true });
                      }
                    }}
                  />
                </FormControl>,
                'City and state fill in from the PIN code.',
              )
            }
          />
          <FormField
            control={form.control}
            name="address1"
            rules={{ validate: (v) => validateRequired('address')(v) ?? true }}
            render={({ field: f }) =>
              field(
                'address1',
                'Address',
                <FormControl>
                  <Input autoComplete="address-line1" className="bg-white" {...f} />
                </FormControl>,
              )
            }
          />
          <FormField
            control={form.control}
            name="address2"
            render={({ field: f }) =>
              field(
                'address2',
                'Locality / landmark (optional)',
                <FormControl>
                  <Input autoComplete="address-line2" className="bg-white" {...f} />
                </FormControl>,
              )
            }
          />
          <div className="grid items-start gap-3 md:grid-cols-2">
            <FormField
              control={form.control}
              name="city"
              rules={{ validate: (v) => validateRequired('city')(v) ?? true }}
              render={({ field: f }) =>
                field(
                  'city',
                  'City',
                  <FormControl>
                    <Input autoComplete="address-level2" className="bg-white" {...f} />
                  </FormControl>,
                )
              }
            />
            <FormField
              control={form.control}
              name="state"
              rules={{ validate: (v) => (v ? true : CHECKOUT_MESSAGES.state) }}
              render={({ field: f }) =>
                field(
                  'state',
                  'State',
                  <FormControl>
                    <select
                      autoComplete="address-level1"
                      className="h-[52px] rounded-input border border-line bg-white px-3 text-base text-brown aria-invalid:border-sale"
                      {...f}
                    >
                      <option value="">Select</option>
                      {INDIAN_STATES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </FormControl>,
                )
              }
            />
          </div>
          <FormField
            control={form.control}
            name="phone"
            rules={{ validate: (v) => validatePhone(v) ?? true }}
            render={({ field: f }) =>
              field(
                'phone',
                'Phone',
                <div className="flex">
                  <span className="grid h-[52px] place-items-center border border-r-0 border-line bg-sand px-3 text-base text-brown-soft">
                    +91
                  </span>
                  <FormControl>
                    <Input
                      type="tel"
                      autoComplete="tel-national"
                      inputMode="numeric"
                      maxLength={14}
                      className="min-w-0 flex-1 bg-white"
                      {...f}
                    />
                  </FormControl>
                </div>,
              )
            }
          />
        </section>

        <section aria-labelledby="co-shipping" className="flex flex-col gap-3.5">
          <h2 id="co-shipping" className={sectionTitle}>
            Shipping method
          </h2>
          <div className={cn(card, 'border-brown bg-ivory')}>
            <span
              aria-hidden
              className="grid size-[18px] place-items-center rounded-full border-[1.5px] border-brown"
            >
              <span className="size-2 rounded-full bg-brown" />
            </span>
            <span className="flex-1">Standard · [X–Y] business days</span>
            <span className="font-medium">Free</span>
          </div>
        </section>

        <section aria-labelledby="co-payment" className="flex flex-col gap-3.5">
          <h2 id="co-payment" className={sectionTitle}>
            Payment
          </h2>
          <p className="-mt-1.5 flex items-center gap-1.5 text-[13px] text-brown-soft">
            <Lock className="size-3.5" strokeWidth={1.4} aria-hidden />
            All transactions are secure and encrypted.
          </p>
          <FormField
            control={form.control}
            name="payment"
            render={({ field: f }) => (
              <FormItem>
                <FormLabel className="sr-only">Payment method</FormLabel>
                <FormControl>
                  <RadioGroup value={f.value} onValueChange={f.onChange} className="gap-0">
                    <label className={cn(card, 'border-b-0')}>
                      <RadioGroupItem value="online" />
                      [Payment provider] — UPI, cards, netbanking, wallets
                    </label>
                    <label className={card}>
                      <RadioGroupItem value="cod" />
                      Cash on delivery
                    </label>
                  </RadioGroup>
                </FormControl>
              </FormItem>
            )}
          />
        </section>

        <FormAlert message={serverError} />
        <Button
          type="submit"
          disabled={processing}
          aria-disabled={processing || undefined}
          className="h-14 w-full text-sm font-medium tracking-[0.2em] uppercase"
        >
          {processing ? (
            <>
              <Loader2 className="motion-safe:animate-spin" strokeWidth={1.4} aria-hidden />
              Processing…
            </>
          ) : (
            <>
              Pay now
              <span className="md:hidden"> · {formatINR(cart.cost.total.amount)}</span>
            </>
          )}
        </Button>
        <p role="status" className="sr-only">
          {processing ? 'Processing your order' : ''}
        </p>

        <nav
          aria-label="Policies"
          className="flex flex-wrap gap-x-5 gap-y-1 border-t border-gold-soft pt-4 text-xs"
        >
          {POLICIES.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              {p.label}
            </Link>
          ))}
        </nav>
      </form>
    </Form>
  );
}
