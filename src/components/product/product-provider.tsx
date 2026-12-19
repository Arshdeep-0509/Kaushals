'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';

import { slugify } from '@/lib/listing/facets';
import { recordRecentlyViewed } from '@/lib/recently-viewed';
import type { Image, ProductDetail, Variant } from '@/lib/types';

import type { Selection } from './selection';
import { commerce, CURRENCY, track } from '@/lib/analytics';

type ProductContextValue = {
  product: ProductDetail;
  /** Colour name, e.g. "Ivory". */
  colour: string;
  /** Size name, e.g. "M"; null when nothing is chosen. */
  size: string | null;
  /** The variant for colour + size, if it exists. */
  variant: Variant | undefined;
  /** Variant whose price is shown: the selected one, else the colour's first available. */
  priceVariant: Variant | undefined;
  /** Gallery shots for the selected colour. */
  images: Image[];
  setColour: (colour: string) => void;
  setSize: (size: string | null) => void;
};

const ProductContext = React.createContext<ProductContextValue | null>(null);

function imagesFor(product: ProductDetail, colour: string): Image[] {
  const own = product.images.filter((image) => image.colour === colour);
  return own.length > 0 ? own : product.images;
}

/**
 * Selected colour and size for the product page. Changes are mirrored to the URL
 * (?colour=gold&size=m, replace, no scroll) so a selection can be shared. Also records the
 * visit in "recently viewed".
 */
export function ProductProvider({
  product,
  initial,
  children,
}: {
  product: ProductDetail;
  initial: Selection;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [colour, setColourState] = React.useState(initial.colour);
  const [size, setSizeState] = React.useState(initial.size);
  const [, startTransition] = React.useTransition();

  React.useEffect(() => {
    recordRecentlyViewed(product.handle);
  }, [product.handle]);

  // view_item once per product opened (not per colour or size change).
  const productRef = React.useRef(product);
  React.useEffect(() => {
    productRef.current = product;
  });
  React.useEffect(() => {
    const p = productRef.current;
    const price = Math.min(...p.variants.map((v) => v.price.amount));
    track(
      'view_item',
      commerce([
        {
          item_id: p.handle,
          item_name: p.title,
          item_category: p.productType,
          price,
          quantity: 1,
          currency: CURRENCY,
        },
      ]),
    );
  }, [product.handle]);

  const writeUrl = React.useCallback(
    (nextColour: string, nextSize: string | null) => {
      const params = new URLSearchParams({ colour: slugify(nextColour) });
      if (nextSize) params.set('size', slugify(nextSize));
      startTransition(() => {
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      });
    },
    [pathname, router],
  );

  const value = React.useMemo<ProductContextValue>(() => {
    const setColour = (next: string) => {
      // Keep the chosen size (it may be sold out in this colour: the panel offers Notify me).
      const nextSize = size;
      setColourState(next);
      setSizeState(nextSize);
      writeUrl(next, nextSize);
    };
    const setSize = (next: string | null) => {
      setSizeState(next);
      writeUrl(colour, next);
    };
    const inColour = product.variants.filter((v) => v.colour === colour);
    const variant = inColour.find((v) => v.size === size);
    return {
      product,
      colour,
      size,
      variant,
      priceVariant: variant ?? inColour.find((v) => v.available) ?? inColour[0],
      images: imagesFor(product, colour),
      setColour,
      setSize,
    };
  }, [product, colour, size, writeUrl]);

  return <ProductContext value={value}>{children}</ProductContext>;
}

export function useProduct(): ProductContextValue {
  const value = React.use(ProductContext);
  if (!value) throw new Error('useProduct must be used inside <ProductProvider>');
  return value;
}
