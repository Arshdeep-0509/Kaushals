'use client';

import * as React from 'react';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import type { Image } from '@/lib/types';
import { cn } from '@/lib/utils';

const MOUSE_ZOOM = 2;
const TAP_ZOOM = 2.5;
const MAX_ZOOM = 4;
const DOUBLE_TAP_MS = 300;
const TAP_SLOP = 24;

type View = { scale: number; x: number; y: number; ox: number; oy: number };
const RESET: View = { scale: 1, x: 0, y: 0, ox: 50, oy: 50 };

type Point = { x: number; y: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * One zoom slide. Mouse: click toggles 2x and the zoomed image follows the pointer.
 * Touch: pinch (1–4x), double-tap toggles 2.5x at the tap, one finger pans while zoomed.
 * At 1x, touch-action pan-x leaves horizontal swipes to the slide track.
 * Pure transform + opacity, so nothing reflows.
 */
export function ZoomableImage({
  image,
  active,
  onZoomedChange,
}: {
  image: Image;
  /** Inactive slides reset to 1x. */
  active: boolean;
  onZoomedChange: (zoomed: boolean) => void;
}) {
  const [view, setView] = React.useState<View>(RESET);
  const [dragging, setDragging] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const pointers = React.useRef(new Map<number, Point>());
  const pinch = React.useRef<{ dist: number; scale: number } | null>(null);
  const pan = React.useRef<{ start: Point; x: number; y: number } | null>(null);
  const lastTap = React.useRef<{ t: number; p: Point } | null>(null);
  const moved = React.useRef(false);

  // Leaving the slide resets it (state adjusted during render, not in an effect).
  const [wasActive, setWasActive] = React.useState(active);
  if (active !== wasActive) {
    setWasActive(active);
    if (!active) setView(RESET);
  }

  const zoomed = view.scale > 1;
  React.useEffect(() => {
    if (active) onZoomedChange(zoomed);
  }, [active, zoomed, onZoomedChange]);

  /** Pointer position as a percentage of the image box (the transform origin). */
  const percent = (p: Point) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return { ox: 50, oy: 50 };
    return {
      ox: Math.min(100, Math.max(0, ((p.x - rect.left) / rect.width) * 100)),
      oy: Math.min(100, Math.max(0, ((p.y - rect.top) / rect.height) * 100)),
    };
  };

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType === 'mouse') return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Not an active pointer (e.g. a synthetic event): track it without capture.
    }
    const p = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, p);
    moved.current = false;
    const [a, b] = [...pointers.current.values()];
    if (a && b) {
      pinch.current = { dist: distance(a, b), scale: view.scale };
      pan.current = null;
      if (view.scale === 1)
        setView((v) => ({ ...v, ...percent({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }) }));
    } else if (view.scale > 1) {
      pan.current = { start: p, x: view.x, y: view.y };
    }
    setDragging(true);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const p = { x: event.clientX, y: event.clientY };
    if (event.pointerType === 'mouse') {
      if (zoomed) setView((v) => ({ ...v, ...percent(p) }));
      return;
    }
    if (!pointers.current.has(event.pointerId)) return;
    const before = pointers.current.get(event.pointerId)!;
    if (distance(before, p) > 2) moved.current = true;
    pointers.current.set(event.pointerId, p);
    const [a, b] = [...pointers.current.values()];
    if (pinch.current && a && b) {
      const scale = Math.min(
        MAX_ZOOM,
        Math.max(1, (pinch.current.scale * distance(a, b)) / pinch.current.dist),
      );
      setView((v) => ({ ...v, scale }));
    } else if (pan.current) {
      const { start, x, y } = pan.current;
      setView((v) => ({ ...v, x: x + p.x - start.x, y: y + p.y - start.y }));
    }
  };

  const onPointerEnd = (event: React.PointerEvent) => {
    if (event.pointerType === 'mouse') return;
    const p = { x: event.clientX, y: event.clientY };
    const wasTap = !moved.current && pointers.current.size === 1 && !pinch.current;
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) {
      pan.current = null;
      setDragging(false);
      setView((v) => (v.scale < 1.05 ? RESET : v));
    }
    if (!wasTap || event.type === 'pointercancel') return;

    const now = performance.now();
    const previous = lastTap.current;
    if (previous && now - previous.t < DOUBLE_TAP_MS && distance(previous.p, p) < TAP_SLOP) {
      lastTap.current = null;
      setView((v) => (v.scale > 1 ? RESET : { ...RESET, scale: TAP_ZOOM, ...percent(p) }));
    } else {
      lastTap.current = { t: now, p };
    }
  };

  const onClick = (event: React.MouseEvent) => {
    // Mouse only: touch taps arrive as pointer events above (click would double-handle).
    if (
      (event.nativeEvent as PointerEvent).pointerType &&
      (event.nativeEvent as PointerEvent).pointerType !== 'mouse'
    )
      return;
    const p = { x: event.clientX, y: event.clientY };
    setView((v) => (v.scale > 1 ? RESET : { ...RESET, scale: MOUSE_ZOOM, ...percent(p) }));
  };

  return (
    <div
      ref={ref}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onClick={onClick}
      className={cn(
        'relative w-[min(100cqw,75cqh)] select-none',
        zoomed ? 'cursor-zoom-out touch-none' : 'cursor-zoom-in touch-pan-x',
      )}
    >
      <div
        className={cn(
          'origin-center will-change-transform',
          !dragging && 'transition-transform duration-(--duration-base) ease-luxe',
        )}
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          transformOrigin: `${view.ox}% ${view.oy}%`,
        }}
      >
        <ImagePlaceholder ratio="3/4" image={image} sizes="100vw" tone="dark" />
      </div>
    </div>
  );
}
