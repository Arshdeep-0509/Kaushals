'use client';

import * as React from 'react';

import { CODE_LENGTH } from '@/lib/auth/types';
import { cn } from '@/lib/utils';
import { digitsOnly } from '@/lib/validation';

/**
 * Six single-digit boxes. Typing advances, Backspace steps back, arrows move, and a paste or
 * one-time-code autofill (which puts all six digits into the first box, so no box has a
 * maxLength) spreads across them.
 */
export function CodeInput({
  value,
  onChange,
  onComplete,
  invalid,
  disabled,
  describedBy,
  firstRef,
}: {
  value: string[];
  onChange: (digits: string[]) => void;
  /** All six boxes have just been filled. */
  onComplete: (code: string) => void;
  invalid: boolean;
  disabled: boolean;
  describedBy?: string;
  firstRef: React.RefObject<HTMLInputElement | null>;
}) {
  const refs = React.useRef<(HTMLInputElement | null)[]>([]);
  const focus = (index: number) =>
    refs.current[Math.max(0, Math.min(CODE_LENGTH - 1, index))]?.focus();

  /** Writes digits from `index` onwards; a full six always starts at the first box. */
  const write = (index: number, text: string) => {
    const digits = digitsOnly(text).slice(0, CODE_LENGTH);
    if (!digits || disabled) return;
    const start = digits.length === CODE_LENGTH ? 0 : index;
    const next = [...value];
    [...digits].forEach((digit, i) => {
      if (start + i < CODE_LENGTH) next[start + i] = digit;
    });
    onChange(next);
    focus(start + digits.length);
    if (next.every(Boolean)) onComplete(next.join(''));
  };

  const onInput = (index: number, raw: string) => {
    const digits = digitsOnly(raw);
    if (!digits) {
      onChange(value.map((d, i) => (i === index ? '' : d)));
      return;
    }
    // Typing beside a digit already there gives two, in either order: keep the new one.
    const old = value[index];
    write(index, digits.length === 2 && old ? digits.replace(old, '') : digits);
  };

  const onKeyDown = (index: number, event: React.KeyboardEvent) => {
    if (event.key === 'Backspace' && !value[index] && index > 0) {
      event.preventDefault();
      onChange(value.map((d, i) => (i === index - 1 ? '' : d)));
      focus(index - 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focus(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focus(index + 1);
    }
  };

  return (
    <div className="grid grid-cols-6 gap-2">
      {value.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
            if (index === 0) firstRef.current = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${index + 1} of ${CODE_LENGTH}`}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          readOnly={disabled}
          value={digit}
          onChange={(event) => onInput(index, event.target.value)}
          onPaste={(event) => {
            event.preventDefault();
            write(index, event.clipboardData.getData('text'));
          }}
          onKeyDown={(event) => onKeyDown(index, event)}
          onFocus={(event) => event.target.select()}
          className={cn(
            'h-14 w-full min-w-0 rounded-none border bg-white text-center text-[22px] text-brown md:h-[58px]',
            'transition-colors duration-(--duration-fast) ease-luxe',
            invalid ? 'border-sale' : digit ? 'border-brown' : 'border-line',
            'focus:border-[1.5px] focus:border-gold focus-visible:outline-offset-0',
          )}
        />
      ))}
    </div>
  );
}
