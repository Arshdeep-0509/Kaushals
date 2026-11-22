import { Badge } from '@/components/ui/badge';
import type { ProductBadge as ProductBadgeValue } from '@/lib/types';

const variantFor = {
  New: 'new',
  Sale: 'sale',
  'Sold out': 'soldout',
} as const satisfies Record<ProductBadgeValue, 'new' | 'sale' | 'soldout'>;

type ProductBadgeProps = {
  badge: ProductBadgeValue | null | undefined;
  className?: string;
};

/** Maps the product `badge` field to the brand Badge variant. Renders nothing when empty. */
export function ProductBadge({ badge, className }: ProductBadgeProps) {
  if (!badge) return null;
  return (
    <Badge variant={variantFor[badge]} className={className}>
      {badge}
    </Badge>
  );
}
