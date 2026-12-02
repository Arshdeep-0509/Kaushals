'use client';

import * as React from 'react';
import { Check } from 'lucide-react';

import { useCart } from './cart-provider';

const SAVE_AFTER_MS = 600;
const MAX = 500;

/** Gift message / delivery note, saved with updateNote 600ms after typing stops. */
export function OrderNote({ initial, label }: { initial: string; label: string }) {
  const { updateNote } = useCart();
  const [note, setNote] = React.useState(initial);
  const [status, setStatus] = React.useState<'idle' | 'saving' | 'saved'>('idle');
  const timer = React.useRef<number | undefined>(undefined);
  const id = React.useId();

  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  const onChange = (value: string) => {
    setNote(value);
    setStatus('saving');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      const result = await updateNote(value);
      setStatus(result?.ok ? 'saved' : 'idle');
    }, SAVE_AFTER_MS);
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={id}
          className="text-xs font-medium tracking-[0.18em] uppercase md:tracking-[0.2em]"
        >
          {label}
        </label>
        <span aria-live="polite" className="flex items-center gap-1 text-xs text-success">
          {status === 'saved' ? (
            <>
              <Check className="size-3.5" strokeWidth={1.4} aria-hidden />
              Saved
            </>
          ) : status === 'saving' ? (
            <span className="text-brown-soft">Saving…</span>
          ) : null}
        </span>
      </div>
      <textarea
        id={id}
        rows={3}
        maxLength={MAX}
        value={note}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Gift message or delivery instructions"
        className="resize-y rounded-input border border-line bg-white p-3 text-base text-brown placeholder:text-placeholder-ink md:text-sm"
      />
    </div>
  );
}
