import { Lock, RotateCcw, Sparkles, Truck, type LucideIcon } from 'lucide-react';

import { Stagger, StaggerItem } from '@/components/motion/stagger';
import type { BrandPromise, PromiseIcon } from '@/lib/types';

const ICONS: Record<PromiseIcon, LucideIcon> = { Sparkles, Truck, RotateCcw, Lock };

/**
 * Brand promises between gold-soft rules. Mobile 2×2 centred · tablet 4 across, title only ·
 * desktop 4 across, icon left of title + text.
 */
export function PromiseStrip({ promises }: { promises: BrandPromise[] }) {
  if (promises.length === 0) return null;

  return (
    <section aria-label="Our promise" className="border-y border-gold-soft">
      <Stagger
        as="ul"
        count={promises.length}
        className="container-site grid grid-cols-2 gap-x-4 gap-y-6 py-7 md:grid-cols-4 md:gap-4 md:py-8 lg:gap-8 lg:py-12"
      >
        {promises.map((promise) => {
          const Icon = ICONS[promise.icon];
          return (
            <StaggerItem
              key={promise.title}
              as="li"
              className="flex flex-col items-center gap-2 text-center lg:flex-row lg:gap-4 lg:text-left"
            >
              <Icon
                className="size-7 shrink-0 text-gold-deep lg:size-8"
                strokeWidth={1.2}
                aria-hidden
              />
              <div className="flex flex-col gap-0.5">
                <p className="font-display text-base text-brown lg:text-lg">{promise.title}</p>
                <p className="text-xs text-brown-soft md:hidden lg:block lg:text-[13px]">
                  {promise.text}
                </p>
              </div>
            </StaggerItem>
          );
        })}
      </Stagger>
    </section>
  );
}
