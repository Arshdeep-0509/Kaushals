'use client';

import * as React from 'react';

/*
 * Open/close state for site overlays, so any component (header, tab bar, product card,
 * mobile menu) can open the menu, search or cart. Only one overlay is open at a time.
 *
 * Overlays are opened from many places rather than a Radix <Trigger>, so Radix cannot
 * return focus on close by itself. openOverlay() remembers the element that had focus and
 * `restoreFocus` (pass it to SheetContent/DialogContent onCloseAutoFocus) puts it back.
 */

export type Overlay = 'menu' | 'search' | 'cart' | 'mega';

type UIContextValue = {
  open: Overlay | null;
  isOpen: (overlay: Overlay) => boolean;
  openOverlay: (overlay: Overlay) => void;
  closeOverlay: (overlay?: Overlay) => void;
  /** For Radix onOpenChange props. */
  setOverlay: (overlay: Overlay, next: boolean) => void;
  /** True while a modal overlay (menu, search, cart) is open. */
  modalOpen: boolean;
  /** onCloseAutoFocus handler: returns focus to whatever opened the overlay. */
  restoreFocus: (event: Event) => void;
};

const UIContext = React.createContext<UIContextValue | null>(null);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState<Overlay | null>(null);
  const returnFocusTo = React.useRef<HTMLElement | null>(null);

  const openOverlay = React.useCallback((overlay: Overlay) => {
    const active = document.activeElement;
    // Keep the original opener when one overlay opens another (menu → search).
    const insideOverlay = active instanceof HTMLElement && active.closest('[role="dialog"]');
    if (active instanceof HTMLElement && active !== document.body && !insideOverlay) {
      returnFocusTo.current = active;
    }
    setOpen(overlay);
  }, []);

  const restoreFocus = React.useCallback((event: Event) => {
    event.preventDefault();
    const target = returnFocusTo.current;
    if (target?.isConnected) target.focus({ preventScroll: true });
  }, []);

  const value = React.useMemo<UIContextValue>(
    () => ({
      open,
      isOpen: (overlay) => open === overlay,
      openOverlay,
      closeOverlay: (overlay) =>
        setOpen((current) => (overlay === undefined || current === overlay ? null : current)),
      setOverlay: (overlay, next) => {
        if (next) openOverlay(overlay);
        else setOpen((current) => (current === overlay ? null : current));
      },
      modalOpen: open !== null && open !== 'mega',
      restoreFocus,
    }),
    [open, openOverlay, restoreFocus],
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI(): UIContextValue {
  const context = React.useContext(UIContext);
  if (!context) throw new Error('useUI must be used inside <UIProvider>');
  return context;
}
