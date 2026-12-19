'use client';

import * as React from 'react';
import { CircleCheck, LoaderCircle } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';

import { sendContactMessage } from '@/app/actions/contact';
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
import { fieldClasses, Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { CONTACT } from '@/lib/constants';
import {
  BUDGET_RANGES,
  CONTACT_MESSAGES,
  CONTACT_METHODS,
  CONTACT_TOPICS,
  MESSAGE_MAX,
  MESSAGE_MIN,
  MIN_FILL_MS,
  ORDER_NUMBER,
  todayInIndia,
  type ContactMethod,
  type ContactTopic,
} from '@/lib/contact';
import { cn } from '@/lib/utils';
import { validateEmail, validatePhone } from '@/lib/validation';
import { FormAlert } from '@/components/ui/form-alert';
import { toast } from '@/lib/toast';
import { track } from '@/lib/analytics';

type Values = {
  name: string;
  email: string;
  phone: string;
  orderNumber: string;
  topic: ContactTopic;
  message: string;
  eventDate: string;
  budget: string;
  method: ContactMethod;
  trap: string;
};

const label = 'text-13 font-normal tracking-normal normal-case text-brown';
/** White on the ivory page (mobile), ivory on the white card (md+). 16px everywhere. */
const input = 'bg-white md:bg-ivory md:text-base';
const select = cn(fieldClasses, input, 'h-13 px-3 aria-invalid:border-sale');

/** Choosing WhatsApp or a call only makes sense with a number to use. */
const needsPhone = (values: Pick<Values, 'topic' | 'method'>) =>
  values.topic === 'bridal' && values.method !== 'email';

/**
 * How long the form has been open. The server turns away anything faster than MIN_FILL_MS;
 * autofill can be, so `settled` waits out the rest and resolves to the time taken.
 */
function useFillTime() {
  const openedAt = React.useRef(0);
  const restart = React.useCallback(() => {
    openedAt.current = performance.now();
  }, []);
  React.useEffect(restart, [restart]);
  const settled = React.useCallback(async () => {
    const left = MIN_FILL_MS - (performance.now() - openedAt.current);
    // A little over: timers may fire a touch early.
    if (left > 0) await new Promise((resolve) => window.setTimeout(resolve, left + 20));
    return Math.round(performance.now() - openedAt.current);
  }, []);
  return { restart, settled };
}

/**
 * Contact form. The browser's checks give instant feedback; sendContactMessage validates
 * again with zod. On success a panel takes the form's place (and the focus).
 */
export function ContactForm({
  order,
  topic,
  name,
  email,
}: {
  /** From ?order= and ?topic=. */
  order: string;
  topic?: ContactTopic;
  /** From the signed-in customer. */
  name: string;
  email: string;
}) {
  const defaults: Values = {
    name,
    email,
    phone: '',
    orderNumber: order,
    topic: topic ?? 'order',
    message: '',
    eventDate: '',
    budget: '',
    method: 'email',
    trap: '',
  };
  const form = useForm<Values>({ defaultValues: defaults });
  const { isSubmitting } = form.formState;
  const [chosenTopic, message] = useWatch({ control: form.control, name: ['topic', 'message'] });
  const bridal = chosenTopic === 'bridal';
  const [sent, setSent] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const headingRef = React.useRef<HTMLHeadingElement>(null);

  const fillTime = useFillTime();

  // Back from signing in, the router shows this same form again: fill in what is empty.
  React.useEffect(() => {
    if (name && !form.getValues('name')) form.setValue('name', name);
    if (email && !form.getValues('email')) form.setValue('email', email);
  }, [name, email, form]);

  // The form and the panel replace each other: move focus to whichever just appeared.
  const wasSent = React.useRef(false);
  React.useEffect(() => {
    if (sent) panelRef.current?.focus();
    else if (wasSent.current) headingRef.current?.focus();
    wasSent.current = sent;
  }, [sent]);

  const onSubmit = async ({ eventDate, budget, method, ...values }: Values) => {
    setServerError(null);
    const elapsed = await fillTime.settled();
    const result = await sendContactMessage({
      ...values,
      ...(values.topic === 'bridal' && { bridal: { eventDate, budget, method } }),
      elapsed,
    }).catch(() => ({ ok: false as const, error: 'Please try again.', fieldErrors: undefined }));

    if (result.ok) {
      track('generate_lead', { lead_source: 'contact', topic: values.topic });
      setSent(true);
      return;
    }
    let focused = false;
    for (const [field, text] of Object.entries(result.fieldErrors ?? {})) {
      if (!(field in defaults)) continue;
      form.setError(field as keyof Values, { message: text }, { shouldFocus: !focused });
      focused = true;
    }
    const detail = focused ? result.error : `${result.error} You can also use WhatsApp or email.`;
    setServerError(`Your message was not sent. ${detail}`);
    toast.error('Your message was not sent', detail);
  };

  const again = () => {
    const { name: lastName, email: lastEmail } = form.getValues();
    form.reset({ ...defaults, orderNumber: '', name: lastName, email: lastEmail });
    fillTime.restart();
    setSent(false);
  };

  if (sent) {
    return (
      <div
        ref={panelRef}
        tabIndex={-1}
        role="status"
        className="flex flex-col items-start gap-4 bg-success-bg p-6 text-brown outline-none md:p-8 lg:p-10"
      >
        <CircleCheck className="size-9 text-success" strokeWidth={1.3} aria-hidden />
        <h2 className="font-display text-22 leading-snug md:text-26">
          Thank you — we’ll reply within {CONTACT.replyTime}.
        </h2>
        <Button variant="outline" onClick={again} className="h-13 px-7">
          Send another message
        </Button>
      </div>
    );
  }

  const text = (
    field: 'name' | 'email' | 'phone' | 'orderNumber',
    title: string,
    props: React.ComponentProps<typeof Input>,
    validate: (value: string, values: Values) => string | null,
  ) => (
    <FormField
      control={form.control}
      name={field}
      rules={{ validate: (value, values) => validate(value.trim(), values) ?? true }}
      render={({ field: f }) => (
        <FormItem className="gap-1.5">
          <FormLabel className={label}>{title}</FormLabel>
          <FormControl>
            <Input {...props} {...f} className={input} />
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
        aria-labelledby="contact-form-title"
        className="relative flex flex-col gap-3.5 text-brown md:gap-[18px] md:border md:border-gold-soft md:bg-white md:p-8 lg:p-10"
      >
        <h2
          ref={headingRef}
          id="contact-form-title"
          tabIndex={-1}
          className="mt-1 font-display text-22 leading-tight outline-none md:mt-0 md:text-26 lg:text-28"
        >
          Send us a message
        </h2>

        <div className="grid items-start gap-3.5 md:grid-cols-2 lg:gap-4">
          {text(
            'name',
            'Full name',
            { autoComplete: 'name', maxLength: 120, required: true },
            (value) => (value ? null : CONTACT_MESSAGES.name),
          )}
          {text(
            'email',
            'Email',
            {
              type: 'email',
              inputMode: 'email',
              autoComplete: 'email',
              maxLength: 254,
              required: true,
            },
            validateEmail,
          )}
          {text(
            'phone',
            'Phone (optional)',
            { type: 'tel', inputMode: 'tel', autoComplete: 'tel', maxLength: 20 },
            (value, values) =>
              value
                ? validatePhone(value)
                : needsPhone(values)
                  ? CONTACT_MESSAGES.phoneNeeded
                  : null,
          )}
          {text(
            'orderNumber',
            'Order number (optional)',
            { placeholder: '#0000', autoComplete: 'off', maxLength: 21 },
            (value) => (!value || ORDER_NUMBER.test(value) ? null : CONTACT_MESSAGES.order),
          )}
        </div>

        <FormField
          control={form.control}
          name="topic"
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <FormLabel className={label}>Topic</FormLabel>
              <FormControl>
                <select {...field} className={select}>
                  {CONTACT_TOPICS.map(({ value, label: title }) => (
                    <option key={value} value={value}>
                      {title}
                    </option>
                  ))}
                </select>
              </FormControl>
            </FormItem>
          )}
        />

        {/* Opens by height (grid rows), like the bag's collapsing lines. Closed: inert. */}
        <div
          inert={!bridal}
          className={cn(
            'grid transition-[grid-template-rows,opacity,margin] duration-(--duration-base) ease-luxe motion-reduce:transition-none',
            // Closed, it must not add a second gap between its neighbours.
            bridal ? 'grid-rows-[1fr]' : '-mt-3.5 grid-rows-[0fr] opacity-0 md:-mt-[18px]',
          )}
        >
          {/* Clipped while it opens, with room for the focus outlines. */}
          <fieldset
            className={cn(
              'min-h-0 min-w-0 overflow-clip [overflow-clip-margin:4px]',
              !bridal && 'invisible',
            )}
          >
            <legend className="sr-only">About your event</legend>
            <div className="grid items-start gap-3.5 md:grid-cols-2 lg:gap-4">
              <FormField
                control={form.control}
                name="eventDate"
                rules={{
                  validate: (value, values) =>
                    values.topic !== 'bridal' || !value || value >= todayInIndia()
                      ? true
                      : CONTACT_MESSAGES.date,
                }}
                render={({ field }) => (
                  <FormItem className="gap-1.5">
                    <FormLabel className={label}>Event date (optional)</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} className={input} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="budget"
                render={({ field }) => (
                  <FormItem className="gap-1.5">
                    <FormLabel className={label}>Budget range (optional)</FormLabel>
                    <FormControl>
                      <select {...field} className={select}>
                        <option value="">Select</option>
                        {BUDGET_RANGES.map((range) => (
                          <option key={range}>{range}</option>
                        ))}
                      </select>
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="method"
              render={({ field }) => (
                <FormItem className="mt-3.5 gap-1">
                  <p id="contact-method" className={label}>
                    Preferred contact
                  </p>
                  <RadioGroup
                    aria-labelledby="contact-method"
                    value={field.value}
                    onValueChange={field.onChange}
                    className="flex flex-wrap gap-x-6 gap-y-0"
                  >
                    {CONTACT_METHODS.map(({ value, label: title }) => (
                      <label
                        key={value}
                        className="flex min-h-11 cursor-pointer items-center gap-2.5 text-15"
                      >
                        <RadioGroupItem value={value} />
                        {title}
                      </label>
                    ))}
                  </RadioGroup>
                </FormItem>
              )}
            />
          </fieldset>
        </div>

        <FormField
          control={form.control}
          name="message"
          rules={{
            validate: (value) => {
              const { length } = value.trim();
              if (length < MESSAGE_MIN) return CONTACT_MESSAGES.message;
              return length > MESSAGE_MAX ? CONTACT_MESSAGES.messageLong : true;
            },
          }}
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <FormLabel className={label}>Message</FormLabel>
              <FormControl>
                <Textarea
                  rows={5}
                  required
                  maxLength={MESSAGE_MAX}
                  {...field}
                  className={cn(input, 'min-h-36 md:min-h-40')}
                />
              </FormControl>
              <div className="flex items-start justify-between gap-4">
                <FormMessage />
                <FormDescription className="ml-auto shrink-0 text-xs tabular-nums">
                  {message.length} / {MESSAGE_MAX}
                  <span className="sr-only"> characters</span>
                </FormDescription>
              </div>
            </FormItem>
          )}
        />

        {/* Honeypot: out of sight, out of the tab order, hidden from assistive technology. */}
        <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
          <label htmlFor="contact-extra">Leave this empty</label>
          <input
            id="contact-extra"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            {...form.register('trap')}
          />
        </div>

        <FormAlert message={serverError} />
        <Button
          type="submit"
          aria-disabled={isSubmitting || undefined}
          className="h-13 px-10 max-lg:w-full lg:self-start"
        >
          {isSubmitting ? (
            <LoaderCircle
              className="size-[18px] motion-safe:animate-spin"
              strokeWidth={1.4}
              aria-hidden
            />
          ) : null}
          {isSubmitting ? 'Sending…' : 'Send message'}
        </Button>
      </form>
    </Form>
  );
}
