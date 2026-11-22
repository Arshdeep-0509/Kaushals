import { cn } from '@/lib/utils';

type OrnamentProps = {
  variant?: 'center' | 'left' | 'line-only';
  className?: string;
};

const line = 'block h-px w-12 bg-gold md:w-16';

/** Brand divider: gold line, rotated gold square, gold line. Decorative only. */
export function Ornament({ variant = 'center', className }: OrnamentProps) {
  if (variant === 'line-only') {
    return <span aria-hidden className={cn(line, className)} />;
  }

  return (
    <span
      aria-hidden
      className={cn(
        'flex items-center gap-3',
        variant === 'center' ? 'justify-center' : 'justify-start',
        className,
      )}
    >
      <span className={line} />
      <span className="block size-1.5 rotate-45 bg-gold" />
      <span className={line} />
    </span>
  );
}
