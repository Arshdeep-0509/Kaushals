import { notify } from '@/components/ui/notify';

/*
 * Typed toast presets: one wording per event across the store. All of them go through
 * notify(), so Sonner still loads only on the first toast.
 *
 * Placement (see components/ui/sonner.tsx): top-right on md+, bottom-centre on mobile,
 * lifted above whichever bottom bar is mounted (--bottom-ui-height).
 */

type Action = { label: string; onClick: () => void };

/** What addedToBag needs to describe the piece. */
type BagProduct = { title: string };
type BagVariant = { colour?: string | null; size?: string | null };

/** "Title · Colour · Size", skipping parts a product does not have. */
export function pieceLabel(product: BagProduct, variant: BagVariant): string {
  return [product.title, variant.colour, variant.size].filter(Boolean).join(' · ');
}

export const toast = {
  success: (message: string, description?: string, action?: Action) =>
    notify(message, { description, action }, 'success'),

  /** Errors stay up longer: they usually need reading. */
  error: (message: string, description?: string, action?: Action) =>
    notify(message, { description, action, duration: 6000 }, 'error'),

  info: (message: string, description?: string, action?: Action) =>
    notify(message, { description, action }, 'info'),

  /** 4s, with a way to the bag (the drawer on md+, the bag page on mobile: caller decides). */
  addedToBag: (product: BagProduct, variant: BagVariant, onViewBag: () => void) =>
    notify('Added to bag', {
      description: pieceLabel(product, variant),
      action: { label: 'View bag', onClick: onViewBag },
    }),

  savedToWishlist: (onView: () => void) =>
    notify('Saved to wishlist', { action: { label: 'View', onClick: onView } }),

  /** "Removed" with Undo. `label` names what went, e.g. "Removed from wishlist". */
  removedWithUndo: (label: string, onUndo: () => void, description?: string) =>
    notify(label, { description, action: { label: 'Undo', onClick: onUndo } }),

  /** A cart or wishlist change was refused because there is no connection. One at a time. */
  offline: (what: 'bag' | 'wishlist') =>
    notify(
      'You’re offline',
      {
        id: 'offline',
        description: `Your ${what} hasn’t changed. Try again once you’re back online.`,
      },
      'error',
    ),

  // Replaces any "You’re offline" toast (same id); its description must not carry over.
  backOnline: () => notify('Back online', { id: 'offline', description: undefined }, 'success'),
};
