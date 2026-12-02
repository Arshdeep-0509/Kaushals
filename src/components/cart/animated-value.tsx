import { cn } from '@/lib/utils';

/** A number that fades in when it changes (summary totals). Opacity only. */
export function AnimatedValue({ children, className }: { children: string; className?: string }) {
  return (
    <span
      key={children}
      className={cn(
        'inline-block animate-in tabular-nums duration-(--duration-base) ease-luxe fade-in-0',
        className,
      )}
    >
      {children}
    </span>
  );
}
