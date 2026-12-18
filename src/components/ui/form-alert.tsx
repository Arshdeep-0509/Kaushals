import { cn } from '@/lib/utils';

/**
 * Inline message for a failed server action, next to the control that ran it. Always
 * rendered (empty when there is nothing to say) so screen readers announce changes. Pair
 * it with toast.error: action failures are never silent and never only transient.
 */
export function FormAlert({
  message,
  id,
  className,
}: {
  message: string | null | undefined;
  id?: string;
  className?: string;
}) {
  return (
    <p id={id} role="alert" className={cn('text-[13px] text-sale empty:hidden', className)}>
      {message}
    </p>
  );
}
