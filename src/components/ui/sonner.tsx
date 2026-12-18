'use client';

import * as React from 'react';
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { Toaster as Sonner, toast, type ToasterProps } from 'sonner';

import { useIsMobile } from '@/hooks/use-media-query';
import { useMounted } from '@/hooks/use-mounted';

/**
 * Mobile: 12px above whichever bottom bar is mounted (tab bar, buy bar, checkout bar…),
 * which publishes its height as --bottom-ui-height (lib/bottom-ui.ts), or 16px with none.
 */
const MOBILE_OFFSET = {
  bottom:
    'max(calc(var(--bottom-ui-height, 0px) + 12px), calc(env(safe-area-inset-bottom) + 16px))',
  left: 16,
  right: 16,
};

const iconProps = { className: 'size-[18px]', strokeWidth: 1.4, 'aria-hidden': true } as const;

/**
 * Brand toaster: top-right on md+, bottom-centre above any bottom bar on mobile.
 * Sonner's own styles use attribute selectors, so overrides need the `!` modifier.
 */
function Toaster({ toastOptions, ...props }: ToasterProps) {
  // Server render and hydration assume mobile.
  const isMobile = useIsMobile();
  const isMdUp = useMounted() && !isMobile;

  return (
    <Sonner
      duration={4000}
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

export { Toaster, toast };
