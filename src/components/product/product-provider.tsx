'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';

import { slugify } from '@/lib/listing/facets';
import { recordRecentlyViewed } from '@/lib/recently-viewed';
import type { Image, ProductDetail, Variant } from '@/lib/types';

import type { Selection } from './selection';

type ProductContextValue = {
  product: ProductDetail;
  /** Colour name, e.g. "Ivory". */
  colour: string;
  /** Size name, e.g. "M"; null when nothing is chosen. */
  size: string | null;
  /** The variant for colour + size, if it exists. */
  variant: Variant | undefined;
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
      // Keep the size if this colour has it in stock; else its first available size.
      const inColour = product.variants.filter((v) => v.colour === next);
      const keep = inColour.find((v) => v.size === size && v.available);
      const nextSize = keep?.size ?? inColour.find((v) => v.available)?.size ?? size;
      setColourState(next);
      setSizeState(nextSize);
      writeUrl(next, nextSize);
    };
    const setSize = (next: string | null) => {
      setSizeState(next);
      writeUrl(colour, next);
    };
    return {
      product,
      colour,
      size,
      variant: product.variants.find((v) => v.colour === colour && v.size === size),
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
