import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { ImageResponse } from 'next/og';

import { SITE_NAME } from '@/lib/constants';
import { colors } from '@/lib/design-tokens';
import { OG_DEFAULT_IMAGE, SHARE_TAGLINE } from '@/lib/seo';

/*
 * /og-default.png: the 1200×630 share card for pages without their own image (lib/seo.ts).
 * Built once at build time. Everything that matters sits in the middle 630px, so it survives
 * the square crop WhatsApp uses for small previews. Keep the file under 300 KB.
 *
 * TODO: replace the text wordmark with the logo file when it is final.
 */

// next/og cannot use the next/font files (woff2): these are the same fonts as TTF.
const font = (file: string) => readFile(join(process.cwd(), 'assets/fonts', file));
const [playfair, jost] = await Promise.all([
  font('PlayfairDisplay-Regular.ttf'),
  font('Jost-Regular.ttf'),
]);

export function GET() {
  const { width, height } = OG_DEFAULT_IMAGE;
  const rule = { width: 72, height: 2, background: colors.gold };
  return new ImageResponse(
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: 14,
        background: colors.ivory,
        color: colors.brown,
      }}
    >
      <div
        style={{
          fontFamily: 'Playfair Display',
          fontSize: 50,
          // Letter-spacing also follows the last letter: the padding re-centres the word.
          letterSpacing: 16,
          paddingLeft: 16,
          textTransform: 'uppercase',
        }}
      >
        {SITE_NAME.replace("'", '’')}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 18, margin: '30px 0 34px' }}>
        <div style={rule} />
        <div
          style={{ width: 11, height: 11, background: colors.gold, transform: 'rotate(45deg)' }}
        />
        <div style={rule} />
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          fontFamily: 'Playfair Display',
          fontSize: 92,
          lineHeight: 1.12,
          letterSpacing: -1,
        }}
      >
        {SHARE_TAGLINE.map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>

      <div
        style={{
          marginTop: 38,
          fontFamily: 'Jost',
          fontSize: 31,
          letterSpacing: 2,
          color: colors['brown-soft'],
        }}
      >
        Indo-western kurtis, lehengas and sarees
      </div>

      <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          width: '100%',
          height: 14,
          background: colors.gold,
        }}
      />
    </div>,
    {
      width,
      height,
      fonts: [
        { name: 'Playfair Display', data: playfair, weight: 400, style: 'normal' },
        { name: 'Jost', data: jost, weight: 400, style: 'normal' },
      ],
    },
  );
}
