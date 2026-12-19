/*
 * Reference list of this folder's components. Import from the component's own file:
 * a barrel import pulls every 'use client' module it re-exports into the page bundle
 * (enforced by ESLint).
 */
/* Shared building blocks used across pages. Import from '@/components/common'. */
export { ColorDots } from './color-dots';
export { Container } from './container';
export { ItalicTitle } from './italic-title';
export { ImagePlaceholder, type ImageRatio, type ImageTone } from './image-placeholder';
export { Ornament } from './ornament';
export { PriceTag } from './price-tag';
export { ProductBadge } from './product-badge';
export { ProductCard, type QuickAddHandler } from './product-card';
export { ProductGrid } from './product-grid';
export { ProductRail } from './product-rail';
export { SectionHeading } from './section-heading';
export {
  SkeletonCard,
  SkeletonGallery,
  SkeletonHero,
  SkeletonPanel,
  SkeletonTable,
  SkeletonText,
} from './skeletons';
export { Wordmark } from './wordmark';
