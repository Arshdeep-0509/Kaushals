'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { SkeletonCard } from '@/components/common/skeleton-card';
import { Crossfade } from '@/components/motion/crossfade';
import { ImageReveal } from '@/components/motion/image-reveal';
import { DURATION } from '@/components/motion/presets';
import { Reveal } from '@/components/motion/reveal';
import { Stagger, StaggerItem } from '@/components/motion/stagger';
import { MotionPreference } from '@/components/motion/use-reduced-motion-safe';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

const SLIDES = [
  { label: 'Hero slide 1 · image or video', tone: 'dark' },
  { label: 'Hero slide 2 · image or video', tone: 'light' },
  { label: 'Hero slide 3 · image or video', tone: 'sand' },
] as const;

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <h3 className="mb-5 text-eyebrow">{title}</h3>
      {children}
    </div>
  );
}

/** Client half of the "Motion" styleguide section. */
export function MotionShowcase() {
  const [simulateReduced, setSimulateReduced] = React.useState(false);
  // Bumping this remounts the demos so the once-only reveals can be replayed.
  const [run, setRun] = React.useState(0);
  const [slide, setSlide] = React.useState(0);

  const go = (delta: number) => setSlide((s) => (s + delta + SLIDES.length) % SLIDES.length);
  const active = SLIDES[slide] ?? SLIDES[0];

  return (
    <MotionPreference reduced={simulateReduced ? true : null}>
      <div className="mb-10 flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-3">
          <Switch
            id="sg-reduced"
            checked={simulateReduced}
            onCheckedChange={(checked) => {
              setSimulateReduced(checked);
              setRun((r) => r + 1);
            }}
          />
          <Label htmlFor="sg-reduced">Simulate reduced motion</Label>
        </div>
        <Button variant="outline" size="sm" onClick={() => setRun((r) => r + 1)}>
          <RotateCcw strokeWidth={1.4} aria-hidden />
          Replay
        </Button>
      </div>

      <div key={run} className="grid grid-cols-1 gap-14 md:gap-16">
        <Block title="Reveal · fadeUp (once, 20% in view)">
          <Reveal className="max-w-xl border border-gold-soft bg-white p-8">
            <p className="text-h3">Grace, woven in gold</p>
            <p className="mt-3 text-body text-brown-soft">
              Opacity 0 → 1 and y 24 → 0 over {DURATION.slow * 1000}ms with ease-luxe.
            </p>
          </Reveal>
        </Block>

        <Block title="Stagger · grid of SkeletonCards (0.08s, capped at 0.6s total)">
          <Stagger className="grid grid-cols-2 gap-x-2.5 gap-y-6 md:grid-cols-4 md:gap-x-4">
            {Array.from({ length: 8 }, (_, i) => (
              <StaggerItem key={i}>
                <SkeletonCard />
              </StaggerItem>
            ))}
          </Stagger>
        </Block>

        <Block title="ImageReveal · scale 1.04 → 1 inside a clipped frame">
          <div className="grid grid-cols-2 gap-4 md:max-w-2xl">
            <ImageReveal ratio="4/5" label="Kurti · 4:5" />
            <ImageReveal ratio="4/5" label="Saree · 4:5" tone="sand" />
          </div>
        </Block>

        <Block title="Crossfade · 1.2s fade + 7s Ken Burns drift">
          <div className="relative">
            <Crossfade activeKey={slide} className="aspect-[4/5] md:aspect-[16/9]">
              <ImagePlaceholder
                ratio="16/9"
                tone={active.tone}
                label={active.label}
                className="size-full"
              />
            </Crossfade>
            <div className="mt-4 flex items-center gap-3">
              <Button variant="icon" aria-label="Previous slide" onClick={() => go(-1)}>
                <ChevronLeft strokeWidth={1.4} aria-hidden />
              </Button>
              <p className="text-small text-brown-soft" aria-live="polite">
                Slide {slide + 1} of {SLIDES.length}
              </p>
              <Button variant="icon" aria-label="Next slide" onClick={() => go(1)}>
                <ChevronRight strokeWidth={1.4} aria-hidden />
              </Button>
            </div>
          </div>
        </Block>
      </div>
    </MotionPreference>
  );
}
