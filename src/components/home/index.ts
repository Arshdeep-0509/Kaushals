/*
 * Reference list of this folder's components. Import from the component's own file:
 * a barrel import pulls every 'use client' module it re-exports into the page bundle
 * (enforced by ESLint).
 */
/*
 * Home page sections, in page order. Server components; client islands are the hero
 * carousel, rails, product cards, the Instagram strip controls and the newsletter form.
 */
export { Hero } from './hero';
export { QuickCategoryChips } from './quick-category-chips';
export { ShopByCategory } from './shop-by-category';
export { NewArrivals } from './new-arrivals';
export { Editorial } from './editorial';
export { ShopByOccasion } from './shop-by-occasion';
export { Bestsellers } from './bestsellers';
export { PromiseStrip } from './promise-strip';
export { ThroughOurLens } from './through-our-lens';
export { Newsletter } from './newsletter';
