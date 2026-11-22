'use client';

import * as React from 'react';
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

import { breakpoints } from '@/lib/design-tokens';

const MD_QUERY = `(min-width: ${breakpoints.md}px)`;

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(MD_QUERY);
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
}

/** True at tablet width and up. Server render assumes mobile. */
function useIsMdUp() {
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(MD_QUERY).matches,
    () => false,
  );
}

/** Clears the mobile tab bar / buy bar. */
const MOBILE_OFFSET = { bottom: 96, left: 16, right: 16 };

const iconProps = { className: 'size-[18px]', strokeWidth: 1.4, 'aria-hidden': true } as const;

/**
 * Brand toaster: top-right on md+, bottom-centre 96px up on mobile.
 * Sonner's own styles use attribute selectors, so overrides need the `!` modifier.
 */
function Toaster({ toastOptions, ...props }: ToasterProps) {
  const isMdUp = useIsMdUp();

  return (
    <Sonner
      position={isMdUp ? 'top-right' : 'bottom-center'}
      offset={isMdUp ? 24 : MOBILE_OFFSET}
      mobileOffset={MOBILE_OFFSET}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon {...iconProps} />,
        info: <InfoIcon {...iconProps} />,
        warning: <TriangleAlertIcon {...iconProps} />,
        error: <OctagonXIcon {...iconProps} />,
        loading: <Loader2Icon {...iconProps} className="size-[18px] animate-spin" />,
      }}
      style={
        {
          '--normal-bg': 'var(--color-brown)',
          '--normal-text': 'var(--color-ivory)',
          '--normal-border': 'var(--color-brown)',
          '--border-radius': '0px',
          '--width': '360px',
        } as React.CSSProperties
      }
      toastOptions={{
        ...toastOptions,
        classNames: {
          toast: 'rounded-none! border-0! bg-brown! text-ivory! shadow-toast! font-sans! gap-3!',
          title: 'text-small! font-medium!',
          description: 'text-small! text-gold-soft!',
          actionButton:
            'bg-transparent! text-gold! text-label! px-2! h-11! rounded-none! hover:text-gold-soft!',
          cancelButton: 'bg-transparent! text-ivory! text-label! px-2! h-11! rounded-none!',
          closeButton: 'bg-brown! text-ivory! border-ivory/40!',
          icon: 'text-gold!',
          ...toastOptions?.classNames,
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
