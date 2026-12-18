'use client';

import { jost, playfair } from './fonts';
import './globals.css';

/*
 * Last resort: the root layout itself failed, so this replaces it and must bring its own
 * <html>, <body>, fonts and styles. Deliberately plain: no providers, no site components
 * (any of them could be what broke), only links and a button.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="en" className={`${playfair.variable} ${jost.variable} h-full`}>
      <body className="flex min-h-full flex-col bg-ivory font-sans text-brown">
        <title>Something went wrong · Kaushal’s</title>
        <header className="flex h-15 items-center justify-center border-b border-gold-soft md:h-21">
          {/* Plain links on purpose: a full page load, in case the client router is what broke. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="text-wordmark text-brown">
            Kaushal’s
          </a>
        </header>
        <main
          role="alert"
          className="flex flex-1 flex-col items-center gap-4 px-5 pt-16 pb-20 text-center md:gap-5 md:pt-24"
        >
          <span aria-hidden className="flex items-center gap-3">
            <span className="block h-px w-12 bg-gold md:w-16" />
            <span className="block size-1.5 rotate-45 bg-gold" />
            <span className="block h-px w-12 bg-gold md:w-16" />
          </span>
          <h1 className="font-display text-[26px] leading-tight md:text-[32px]">
            Something went wrong
          </h1>
          <p className="max-w-[460px] text-[15px] leading-relaxed text-brown-soft">
            It’s not you — something on our side didn’t load. Please try again in a moment.
          </p>
          <div className="mt-2 flex w-full max-w-[360px] flex-col gap-2.5 md:w-auto md:max-w-none md:flex-row md:gap-3">
            <button
              type="button"
              onClick={() => retry()}
              className="h-[50px] cursor-pointer bg-brown px-7 text-label text-ivory hover:bg-ink"
            >
              Try again
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className="inline-flex h-[50px] items-center justify-center border border-brown px-7 text-label text-brown hover:bg-brown hover:text-ivory"
            >
              Back to home
            </a>
          </div>
          {error.digest ? (
            <p className="text-xs text-brown-soft">Reference: {error.digest}</p>
          ) : null}
        </main>
      </body>
    </html>
  );
}
