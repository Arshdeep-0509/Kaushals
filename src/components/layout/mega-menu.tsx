'use client';

import * as React from 'react';
import Link from 'next/link';

import * as m from 'motion/react-m';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { Stagger, StaggerItem } from '@/components/motion/stagger';
import { useReducedMotionSafe } from '@/components/motion/use-reduced-motion-safe';
import { MEGA_MENU, ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';

import { useUI } from './ui-provider';

export const MEGA_MENU_ID = 'mega-menu';

const OPEN_DELAY = 150;
const CLOSE_GRACE = 200;

/**
 * Hover intent + click/keyboard control for the desktop Shop menu. Open state lives in
 * UIProvider ('mega') so route changes and other overlays can close it.
 */
export function useMegaMenu() {
  const ui = useUI();
  const open = ui.isOpen('mega');
  const openTimer = React.useRef<number | undefined>(undefined);
  const closeTimer = React.useRef<number | undefined>(undefined);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const focusOnOpen = React.useRef(false);
  const { openOverlay, closeOverlay } = ui;

  const clearTimers = React.useCallback(() => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  }, []);

  React.useEffect(() => clearTimers, [clearTimers]);

  const close = React.useCallback(
    (returnFocus = false) => {
      clearTimers();
      closeOverlay('mega');
      if (returnFocus) triggerRef.current?.focus();
    },
    [clearTimers, closeOverlay],
  );

  // Keyboard open: move focus to the first link once the panel is visible.
  React.useEffect(() => {
    if (!open || !focusOnOpen.current) return;
    focusOnOpen.current = false;
    panelRef.current?.querySelector<HTMLElement>('a[href]')?.focus();
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  return {
    open,
    triggerRef,
    panelRef,
    close,
    scheduleOpen: () => {
      window.clearTimeout(closeTimer.current);
      openTimer.current = window.setTimeout(() => openOverlay('mega'), OPEN_DELAY);
    },
    scheduleClose: () => {
      window.clearTimeout(openTimer.current);
      closeTimer.current = window.setTimeout(() => closeOverlay('mega'), CLOSE_GRACE);
    },
    cancelClose: () => window.clearTimeout(closeTimer.current),
    /** Click / Enter / Space. `detail === 0` means keyboard activation. */
    toggle: (event: React.MouseEvent) => {
      clearTimers();
      if (open) {
        closeOverlay('mega');
      } else {
        openOverlay('mega');
        if (event.detail === 0) focusOnOpen.current = true;
      }
    },
  };
}

type MegaMenuPanelProps = {
  open: boolean;
  panelRef: React.RefObject<HTMLDivElement | null>;
  pathname: string | null;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onClose: () => void;
};

const columnHeading = 'mb-1.5 text-xs font-medium tracking-[0.24em] text-brown-soft uppercase';

/** Full-width Shop panel under the header, with a dimmed page behind it. */
export function MegaMenuPanel({
  open,
  panelRef,
  pathname,
  onMouseEnter,
  onMouseLeave,
  onClose,
}: MegaMenuPanelProps) {
  const [categories, featured, occasions] = MEGA_MENU.columns;
  const { dropDown } = useReducedMotionSafe();

  return (
    <div id={MEGA_MENU_ID} hidden={!open} className="absolute inset-x-0 top-full text-brown">
      {/* Content renders only while open: nothing to hydrate on pages where it never opens. */}
      {open ? (
        <>
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-dvh animate-in bg-ink/35 duration-(--duration-fast) fade-in-0"
            onClick={onClose}
          />
          {/* Keyed on open so the fade + drop and the column stagger replay on every open. */}
          <m.div
            key={open ? 'open' : 'closed'}
            ref={panelRef}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            initial="hidden"
            animate="show"
            variants={dropDown}
            className="relative border-b border-gold-soft bg-ivory shadow-menu"
          >
            <Stagger
              as="nav"
              trigger="mount"
              interval={0.04}
              count={5}
              aria-label="Shop menu"
              className="container-site grid grid-cols-5 gap-10 pt-12 pb-14"
            >
              {categories ? (
                <StaggerItem variant="menuItem" className="flex flex-col gap-3.5">
                  <h2 className={columnHeading}>{categories.title}</h2>
                  {categories.links.map((link) => {
                    const active = pathname === link.href;
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'self-start link-underline font-display text-[22px] leading-snug text-brown hover:text-ink',
                        )}
                      >
                        {link.label}
                      </Link>
                    );
                  })}
                </StaggerItem>
              ) : null}

              {[featured, occasions].map((column) =>
                column ? (
                  <StaggerItem
                    key={column.title}
                    variant="menuItem"
                    className="flex flex-col gap-3.5 text-[15px]"
                  >
                    <h2 className={columnHeading}>{column.title}</h2>
                    {column.links.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        aria-current={pathname === link.href ? 'page' : undefined}
                        className={cn(
                          'self-start link-underline py-0.5',
                          link.href === ROUTES.collection('sale') ? 'text-sale' : 'text-brown',
                        )}
                      >
                        {link.label}
                      </Link>
                    ))}
                  </StaggerItem>
                ) : null,
              )}

              {MEGA_MENU.tiles.map((tile) => (
                <StaggerItem key={tile.href + tile.label} variant="menuItem">
                  <Link href={tile.href} className="group flex flex-col gap-3">
                    <ImagePlaceholder ratio="4/5" label={tile.imageLabel} decorative />
                    <span className="font-display text-lg text-brown">{tile.label}</span>
                    <span className="text-xs font-medium tracking-[0.22em] text-brown uppercase underline-offset-4 group-hover:underline group-hover:decoration-gold">
                      Shop now
                    </span>
                  </Link>
                </StaggerItem>
              ))}
            </Stagger>
          </m.div>
        </>
      ) : null}
    </div>
  );
}
