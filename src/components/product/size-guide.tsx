'use client';

import * as React from 'react';
import { X } from 'lucide-react';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-media-query';
import type { SizeChart } from '@/lib/types';
import { cn } from '@/lib/utils';

export type SizeUnit = 'in' | 'cm';

const UNIT_LABEL: Record<SizeUnit, string> = { in: 'inches', cm: 'centimetres' };

/** Inches as charted; cm = x 2.54, one decimal. Text values ("5.5 m") pass through. */
export function formatMeasure(value: number | string, unit: SizeUnit): string {
  if (typeof value === 'string') return value;
  const n = unit === 'cm' ? value * 2.54 : value;
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/** Inches | Cm segmented toggle (a labelled group of pressed buttons). */
export function UnitToggle({
  unit,
  onChange,
  className,
}: {
  unit: SizeUnit;
  onChange: (unit: SizeUnit) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label="Units"
      className={cn(
        'grid grid-cols-2 border border-brown md:w-max md:justify-self-start',
        className,
      )}
    >
      {(['in', 'cm'] as const).map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={unit === value}
          onClick={() => onChange(value)}
          className={cn(
            'h-11 cursor-pointer px-5 text-[13px] tracking-[0.14em] uppercase transition-colors duration-(--duration-fast) ease-luxe md:h-10',
            unit === value ? 'bg-brown text-ivory' : 'bg-transparent text-brown hover:bg-sand',
          )}
        >
          {value === 'in' ? 'Inches' : 'Cm'}
        </button>
      ))}
    </div>
  );
}

/**
 * The size chart table on its own (also for the /pages/size-guide page). Scrolls
 * horizontally inside its frame on narrow screens.
 */
export function SizeGuideTable({ chart, unit }: { chart: SizeChart; unit: SizeUnit }) {
  return (
    <div
      className="overflow-x-auto border border-gold-soft bg-white"
      role="region"
      aria-label={`${chart.productType} size chart`}
      tabIndex={0}
    >
      <table className="w-full min-w-[420px] border-collapse text-center text-sm md:min-w-[520px]">
        <caption className="sr-only">
          {chart.productType} body measurements in {UNIT_LABEL[unit]}
        </caption>
        <thead>
          <tr className="bg-brown text-ivory">
            <th
              scope="col"
              className="px-1.5 py-3 text-[11px] font-medium tracking-[0.12em] uppercase md:px-3 md:py-3.5 md:text-xs md:tracking-[0.14em]"
            >
              Size
            </th>
            {chart.columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className="px-1.5 py-3 text-[11px] font-medium tracking-[0.12em] uppercase md:px-3 md:py-3.5 md:text-xs md:tracking-[0.14em]"
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chart.rows.map((row) => (
            <tr key={row.size} className="border-t border-sand">
              <th scope="row" className="px-1.5 py-[13px] font-medium md:px-3 md:py-3.5">
                {row.size}
              </th>
              {row.values.map((value, i) => (
                <td
                  key={chart.columns[i]?.key ?? i}
                  className="px-1.5 py-[13px] tabular-nums md:px-3 md:py-3.5"
                >
                  {formatMeasure(value, unit)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HowToMeasure({ unit }: { unit: SizeUnit }) {
  return (
    <div className="flex items-center gap-3.5 md:flex-wrap md:gap-6">
      <ImagePlaceholder
        ratio="3/4"
        label="How to measure"
        className="w-24 shrink-0 md:w-40"
        decorative
      />
      <p className="text-sm leading-relaxed md:flex-[1_1_280px] md:leading-[1.75]">
        [How to measure: bust at the fullest point, waist at the narrowest, hip at the widest.
        Measurements are body measurements in {UNIT_LABEL[unit]}.]
      </p>
    </div>
  );
}

type SizeGuideProps = {
  chart: SizeChart;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Size guide for the product's type. md+: centred dialog (640px tablet, 760px desktop).
 * Mobile: bottom sheet (max 92dvh) with a drag handle, full-width unit toggle and "Got it".
 */
export function SizeGuide({ chart, open, onOpenChange }: SizeGuideProps) {
  const isMobile = useIsMobile();
  const [unit, setUnit] = React.useState<SizeUnit>('in');

  const heading = (
    <div className="flex flex-col gap-1 md:gap-2">
      <p className="text-[11px] font-medium tracking-[0.24em] text-brown-soft uppercase md:text-xs md:tracking-[0.26em]">
        {chart.productType}
      </p>
    </div>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          aria-describedby={undefined}
          className="gap-[18px] bg-ivory px-5 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+28px)]"
        >
          <div className="flex items-center justify-between">
            <div>
              {heading}
              <SheetTitle className="mt-0.5 font-display text-[26px]">Size Guide</SheetTitle>
            </div>
            <SheetClose className="grid size-11 cursor-pointer place-items-center text-brown">
              <X className="size-5" strokeWidth={1.4} aria-hidden />
              <span className="sr-only">Close size guide</span>
            </SheetClose>
          </div>
          <UnitToggle unit={unit} onChange={setUnit} />
          <SizeGuideTable chart={chart} unit={unit} />
          <HowToMeasure unit={unit} />
          <SheetClose asChild>
            <Button className="h-[52px] w-full">Got it</Button>
          </SheetClose>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-[640px] gap-6 p-[clamp(24px,4vw,48px)] md:max-w-[640px] lg:max-w-[760px] lg:p-[clamp(24px,4vw,48px)]"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            {heading}
            <DialogTitle className="mt-2 font-display text-[32px] leading-tight">
              Size Guide
            </DialogTitle>
            <DialogDescription className="sr-only">
              Body measurements for each size, in inches or centimetres.
            </DialogDescription>
          </div>
          <DialogClose className="grid size-11 cursor-pointer place-items-center text-brown hover:bg-sand">
            <X className="size-5" strokeWidth={1.4} aria-hidden />
            <span className="sr-only">Close size guide</span>
          </DialogClose>
        </div>
        <UnitToggle unit={unit} onChange={setUnit} />
        <SizeGuideTable chart={chart} unit={unit} />
        <HowToMeasure unit={unit} />
      </DialogContent>
    </Dialog>
  );
}
