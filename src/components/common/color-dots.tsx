import type { ColourSwatch } from '@/lib/types';
import { cn } from '@/lib/utils';

type ColorDotsProps = {
  swatches: ColourSwatch[];
  /** Dots shown before collapsing into "+N". */
  max?: number;
  className?: string;
};

/** Up to `max` 12px colour dots, then "+N". */
export function ColorDots({ swatches, max = 4, className }: ColorDotsProps) {
  if (swatches.length === 0) return null;
  const shown = swatches.slice(0, max);
  const extra = swatches.length - shown.length;

  return (
    <ul aria-label="Available colours" className={cn('flex items-center gap-1.5', className)}>
      {shown.map((swatch) => (
        <li key={swatch.name} className="flex">
          <span
            role="img"
            aria-label={swatch.name}
            title={swatch.name}
            className="block size-3 rounded-full border border-line"
            // Swatch colours are product data, not design tokens.
            style={{ backgroundColor: swatch.hex }}
          />
        </li>
      ))}
      {extra > 0 ? (
        <li className="text-xs leading-none text-brown-soft">
          <span aria-hidden>+{extra}</span>
          <span className="sr-only">
            and {extra} more {extra === 1 ? 'colour' : 'colours'}
          </span>
        </li>
      ) : null}
    </ul>
  );
}
