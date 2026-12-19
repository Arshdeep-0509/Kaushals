'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LoaderCircle } from 'lucide-react';
import { AnimatePresence, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';

import { requestCode, verifyCode } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import { safeNextPath } from '@/lib/auth/next-path';
import { useSession } from '@/lib/auth/session-provider';
import { CODE_LENGTH, RESEND_SECONDS } from '@/lib/auth/types';
import { ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { validateEmail } from '@/lib/validation';
import { useWishlist } from '@/lib/wishlist/wishlist-provider';

import { CodeInput } from './code-input';
import { toast } from '@/lib/toast';
import { track } from '@/lib/analytics';

const EMPTY = Array.from({ length: CODE_LENGTH }, () => '');
const FAILED = 'Something went wrong. Please try again.';

const heading = 'font-display text-32 leading-tight text-brown md:text-4xl lg:text-44';
const fieldLabel = 'text-xs font-medium tracking-[0.18em] text-brown uppercase';
const inlineLink = 'text-brown underline underline-offset-4 hover:text-ink';

function Spinner() {
  return (
    <LoaderCircle className="size-[18px] motion-safe:animate-spin" strokeWidth={1.4} aria-hidden />
  );
}

/** Runs `onShown` once the step is on screen (after the last one has faded): moves focus. */
function StepBody({ onShown, children }: { onShown: () => void; children: React.ReactNode }) {
  const shown = React.useRef(onShown);
  React.useEffect(() => {
    shown.current();
  }, []);
  return children;
}

/**
 * "Didn’t get it? Resend in 0:30", then a "Resend code" button. Remount it (by key) to
 * restart the countdown after a new code.
 */
function Resend({
  ready,
  pending,
  onResend,
}: {
  /** Skip the wait: the current code is locked or expired. */
  ready: boolean;
  pending: boolean;
  onResend: () => void;
}) {
  const [left, setLeft] = React.useState(RESEND_SECONDS);
  React.useEffect(() => {
    const end = Date.now() + RESEND_SECONDS * 1000;
    const timer = window.setInterval(() => {
      const next = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(next);
      if (next === 0) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <p className="flex min-h-11 flex-wrap items-center gap-x-1.5 text-sm text-brown-soft max-md:justify-center">
      Didn’t get it?{' '}
      {left > 0 && !ready ? (
        <span className="tabular-nums">Resend in 0:{String(left).padStart(2, '0')}</span>
      ) : (
        <button
          type="button"
          onClick={onResend}
          disabled={pending}
          className="min-h-11 cursor-pointer font-medium text-brown underline decoration-gold underline-offset-4 hover:text-ink disabled:cursor-default disabled:opacity-60"
        >
          {pending ? 'Sending…' : 'Resend code'}
        </button>
      )}
    </p>
  );
}

/**
 * Two-step sign-in: email, then the 6-digit code (submits itself when complete). Afterwards
 * the device's wishlist is merged with the account's and the shopper goes to ?next=.
 */
export function LoginForm() {
  const router = useRouter();
  const { setSession } = useSession();
  const { syncWithAccount } = useWishlist();
  const reduce = useReducedMotion() ?? false;
  const id = React.useId();

  const [step, setStep] = React.useState<'email' | 'code'>('email');
  const [email, setEmail] = React.useState('');
  const [digits, setDigits] = React.useState<string[]>(EMPTY);
  const [error, setError] = React.useState<string | null>(null);
  const [shake, setShake] = React.useState(false);
  const [needsNewCode, setNeedsNewCode] = React.useState(false);
  /** Bumps with every code sent: restarts the resend countdown. */
  const [sent, setSent] = React.useState(0);
  const [pending, setPending] = React.useState<'send' | 'verify' | null>(null);

  const emailRef = React.useRef<HTMLInputElement>(null);
  const firstDigitRef = React.useRef<HTMLInputElement>(null);
  /** False until a step changes, so loading the page never grabs focus. */
  const moved = React.useRef(false);

  const send = async () => {
    if (pending) return;
    const problem = validateEmail(email);
    if (problem) {
      setError(problem);
      emailRef.current?.focus();
      return;
    }
    setPending('send');
    setError(null);
    const result = await requestCode(email).catch(() => ({ ok: false as const, error: FAILED }));
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      // Correctable problems stay inline; a failed request also gets a toast.
      if (result.error === FAILED) toast.error('We couldn’t send a code', result.error);
      return;
    }
    if (result.devCode) notify(`Development code: ${result.devCode}`);
    setDigits(EMPTY);
    setNeedsNewCode(false);
    setSent((n) => n + 1);
    if (step === 'email') {
      moved.current = true;
      setStep('code');
    } else {
      if (!result.devCode) notify('New code sent');
      firstDigitRef.current?.focus();
    }
  };

  const verify = async (code: string) => {
    if (pending || needsNewCode) return;
    if (code.length < CODE_LENGTH) {
      setError('Enter the 6-digit code.');
      firstDigitRef.current?.focus();
      return;
    }
    setPending('verify');
    setError(null);
    const result = await verifyCode(email, code).catch(() => ({
      ok: false as const,
      error: FAILED,
      needsNewCode: false,
    }));
    if (!result.ok) {
      setPending(null);
      setError(result.error);
      if (result.error === FAILED) toast.error('We couldn’t sign you in', result.error);
      setNeedsNewCode(result.needsNewCode);
      setDigits(EMPTY);
      setShake(true);
      firstDigitRef.current?.focus();
      return;
    }
    track('login', { method: 'email_code' });
    // Signed in. If this fails, the list is still on this device and syncs on the next page.
    await syncWithAccount(result.session.customerId);
    setSession(result.session);
    // The button stays busy until the next page replaces this one.
    router.replace(safeNextPath(new URLSearchParams(window.location.search).get('next')));
  };

  const back = () => {
    moved.current = true;
    setError(null);
    setDigits(EMPTY);
    setNeedsNewCode(false);
    setStep('email');
  };

  const errorId = `${id}-error`;
  // Always mounted, so screen readers announce a message that appears later.
  const errorLine = (
    <p id={errorId} role="alert" className="text-13 text-sale empty:hidden">
      {error}
    </p>
  );

  const offset = reduce ? 0 : 16;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-eyebrow text-brown-soft md:text-xs">
        My account · Step {step === 'email' ? 1 : 2} of 2
      </p>

      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={step}
          initial={{ opacity: 0, x: offset }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -offset }}
          transition={{ duration: reduce ? 0.01 : 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          {step === 'email' ? (
            <StepBody onShown={() => moved.current && emailRef.current?.focus()}>
              <form
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  void send();
                }}
                className="flex flex-col gap-5"
              >
                <h1 className={heading}>
                  Welcome <em className="italic">back</em>
                </h1>
                <p className="text-15 leading-[1.7] text-brown">
                  Enter your email and we’ll send a 6-digit code. New here? This creates your
                  account.
                </p>
                <div className="flex flex-col gap-2">
                  <label htmlFor={`${id}-email`} className={fieldLabel}>
                    Email address
                  </label>
                  <Input
                    ref={emailRef}
                    id={`${id}-email`}
                    type="email"
                    name="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={254}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError(null);
                    }}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    className="h-13 md:text-base"
                  />
                  {errorLine}
                </div>
                <Button
                  type="submit"
                  size="full"
                  aria-disabled={pending !== null || undefined}
                  className="h-13"
                >
                  {pending === 'send' ? <Spinner /> : null}
                  {pending === 'send' ? 'Sending…' : 'Send code'}
                </Button>
              </form>
            </StepBody>
          ) : (
            <StepBody onShown={() => firstDigitRef.current?.focus()}>
              <form
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  void verify(digits.join(''));
                }}
                className="flex flex-col gap-5"
              >
                <h1 className={heading}>
                  Check your <em className="italic">inbox</em>
                </h1>
                <p className="text-15 leading-[1.7] text-brown">
                  We sent a code to{' '}
                  <strong className="font-medium break-words">{email.trim()}</strong>.{' '}
                  <button
                    type="button"
                    onClick={back}
                    disabled={pending !== null}
                    className="relative cursor-pointer text-sale underline underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-3"
                  >
                    Change<span className="sr-only"> email address</span>
                  </button>
                </p>
                <fieldset
                  className={cn('min-w-0', shake && 'motion-safe:animate-shake')}
                  onAnimationEnd={() => setShake(false)}
                >
                  <legend className={cn(fieldLabel, 'mb-2')}>Enter code</legend>
                  <CodeInput
                    value={digits}
                    onChange={(next) => {
                      setDigits(next);
                      if (!needsNewCode) setError(null);
                    }}
                    onComplete={(code) => void verify(code)}
                    invalid={error !== null}
                    disabled={pending !== null || needsNewCode}
                    describedBy={error ? errorId : undefined}
                    firstRef={firstDigitRef}
                  />
                  <div className="mt-2">{errorLine}</div>
                </fieldset>
                <Button
                  type="submit"
                  size="full"
                  disabled={needsNewCode}
                  aria-disabled={pending !== null || undefined}
                  className="h-13"
                >
                  {pending === 'verify' ? <Spinner /> : null}
                  {pending === 'verify' ? 'Signing in…' : 'Sign in'}
                </Button>
                <Resend
                  key={sent}
                  ready={needsNewCode}
                  pending={pending === 'send'}
                  onResend={() => void send()}
                />
              </form>
            </StepBody>
          )}
        </m.div>
      </AnimatePresence>

      <p className="text-13 leading-[1.7] text-brown-soft max-md:text-center">
        By continuing you agree to our{' '}
        <Link href={ROUTES.page('terms')} className={inlineLink}>
          Terms
        </Link>{' '}
        and{' '}
        <Link href={ROUTES.page('privacy')} className={inlineLink}>
          Privacy policy
        </Link>
        . Guests can check out without an account.
      </p>
    </div>
  );
}
