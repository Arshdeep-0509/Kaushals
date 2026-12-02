'use client';

import Link from 'next/link';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { ROUTES } from '@/lib/constants';
import type { ProductDetail, Variant } from '@/lib/types';

type Fact = { term: string; value: string };

/**
 * Facts from product meta, in display order and only when present. Garment-only rows
 * (fit, neck, sleeve) are skipped for sarees; SKU follows the selected variant.
 */
function facts(product: ProductDetail, variant: Variant | undefined): Fact[] {
  const { meta } = product;
  const garment = product.productType !== 'Saree';
  const rows: [string, string | undefined, boolean?][] = [
    ['Fabric', meta.fabric],
    ['Fit', meta.fit, garment],
    ['Neck / Collar', meta.neckType ?? meta.collar, garment],
    ['Sleeve', meta.sleeve, garment],
    ['Occasion', meta.occasion],
    ['Work type', meta.workType],
    ['Set contents', meta.setContents],
    ['Blouse included', meta.blouseIncluded],
    ['Saree length', meta.sareeLength],
    ['SKU', variant?.sku],
  ];
  return rows.flatMap(([term, value, show = true]) => (value && show ? [{ term, value }] : []));
}

/** Two-column <dl> between gold-soft hairlines. */
export function ProductFacts({
  product,
  variant,
}: {
  product: ProductDetail;
  variant: Variant | undefined;
}) {
  const rows = facts(product, variant);
  if (rows.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 border-y border-gold-soft py-4 text-sm md:gap-3 lg:gap-x-5 lg:gap-y-3.5 lg:py-[18px]">
      {rows.map((row) => (
        <div key={row.term} className="min-w-0">
          <dt className="text-[11px] tracking-[0.18em] text-brown-soft uppercase lg:tracking-[0.2em]">
            {row.term}
          </dt>
          <dd className="mt-1 break-words">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// The size here replaces text-label's, so its weight and case are restated.
const trigger =
  'min-h-14 py-0 text-[13px] font-medium uppercase tracking-[0.18em] md:min-h-[54px] md:text-xs lg:min-h-14 lg:text-[13px] lg:tracking-[0.2em]';
const body = 'pb-4 text-[15px] leading-[1.7] lg:pb-5 lg:leading-[1.75]';
const link = 'text-brown underline decoration-gold underline-offset-4 hover:text-ink';

/**
 * Description, Fabric & care, Size & fit, Shipping & returns. One open at a time;
 * Description starts open. `descriptionHtml` must already be sanitised on the server.
 */
export function ProductAccordions({
  product,
  descriptionHtml,
  onSizeGuide,
}: {
  product: ProductDetail;
  descriptionHtml: string;
  onSizeGuide?: () => void;
}) {
  const { meta } = product;
  const care = (meta.care ?? '')
    .split(/,\s*|;\s*/)
    .map((c) => c.trim())
    .filter(Boolean);

  return (
    <div className="-mt-5 lg:-mt-[22px]">
      {/* The accordion headers are h3s; this keeps the outline h1 > h2 > h3. */}
      <h2 className="sr-only">Product information</h2>
      <Accordion type="single" collapsible defaultValue="description">
        <AccordionItem value="description" className="border-gold-soft">
          <AccordionTrigger className={trigger}>Description</AccordionTrigger>
          <AccordionContent className={body}>
            <div
              className="flex flex-col gap-3 [&_li]:ml-5 [&_ol]:list-decimal [&_strong]:font-medium [&_ul]:list-disc"
              // Sanitised server-side (lib/sanitize-html): p, ul, ol, li, strong, em, br only.
              dangerouslySetInnerHTML={{ __html: descriptionHtml }}
            />
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="fabric" className="border-gold-soft">
          <AccordionTrigger className={trigger}>Fabric &amp; care</AccordionTrigger>
          <AccordionContent className={body}>
            {meta.fabric ? (
              <p>
                <span className="font-medium">Fabric:</span> {meta.fabric}
              </p>
            ) : null}
            {care.length ? (
              <ul aria-label="Care" className="mt-3 flex flex-col gap-2">
                {care.map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <span aria-hidden className="size-1.5 shrink-0 rotate-45 bg-gold" />
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="fit" className="border-gold-soft">
          <AccordionTrigger className={trigger}>Size &amp; fit</AccordionTrigger>
          <AccordionContent className={body}>
            <p>Model is [5’7”] and wears size [S].</p>
            {meta.fit ? (
              <p className="mt-2">
                <span className="font-medium">Fit:</span> {meta.fit}
              </p>
            ) : null}
            {onSizeGuide ? (
              <button
                type="button"
                onClick={onSizeGuide}
                aria-haspopup="dialog"
                className={`mt-3 inline-flex min-h-11 cursor-pointer items-center ${link}`}
              >
                Open size guide
              </button>
            ) : null}
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="shipping" className="border-gold-soft">
          <AccordionTrigger className={trigger}>Shipping &amp; returns</AccordionTrigger>
          <AccordionContent className={body}>
            <p>
              [Dispatch within [X] working days; delivery estimate shown at checkout. Easy [X]-day
              returns and exchanges on unworn pieces with tags.]
            </p>
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
              <Link
                href={ROUTES.page('shipping')}
                className={`inline-flex min-h-11 items-center ${link}`}
              >
                Shipping policy
              </Link>
              <Link
                href={ROUTES.page('returns')}
                className={`inline-flex min-h-11 items-center ${link}`}
              >
                Returns &amp; exchanges
              </Link>
            </p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
