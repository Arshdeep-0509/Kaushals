'use client';

import { useConsent } from '@/components/layout/consent';

/*
 * Vendor tags, loaded only after consent. Nothing loads yet: add the IDs and uncomment.
 * Events already reach window.dataLayer through track() (lib/analytics.ts), so GA4 / GTM
 * picks them up as soon as its script is here; Meta Pixel needs a small dataLayer -> fbq
 * mapping (add_to_cart -> AddToCart, view_item -> ViewContent, begin_checkout ->
 * InitiateCheckout, generate_lead -> Lead).
 *
 *   import Script from 'next/script';
 */
export function VendorScripts() {
  const { consent } = useConsent();
  const analytics = consent?.analytics === true;
  const marketing = consent?.marketing === true;
  if (!analytics && !marketing) return null;

  return (
    <>
      {/* ------------------------------------------------ GA4 (analytics consent) ------ */}
      {/* analytics ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA4_ID}`}
            strategy="afterInteractive"
          />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${process.env.NEXT_PUBLIC_GA4_ID}', { send_page_view: false });`}
          </Script>
        </>
      ) : null */}

      {/* ------------------------------------------ Meta Pixel (marketing consent) ----- */}
      {/* marketing ? (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){...}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${process.env.NEXT_PUBLIC_META_PIXEL_ID}');`}
        </Script>
      ) : null */}
    </>
  );
}
