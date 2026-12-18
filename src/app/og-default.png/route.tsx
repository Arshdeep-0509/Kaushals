import { ImageResponse } from 'next/og';

import { colors } from '@/lib/design-tokens';

/*
 * /og-default.png: the 1200×630 share card for pages without their own image (lib/seo.ts).
 * Placeholder in the brand colours: ivory ground, gold rules, the wordmark in brown. Built
 * once at build time; replace with an editorial photo card when photography exists.
 */
export function GET() {
  const rule = { width: 96, height: 2, background: colors.gold };
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 36,
        background: colors.ivory,
        color: colors.brown,
        fontFamily: 'Georgia, serif',
        border: `24px solid ${colors.white}`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <div style={rule} />
        <div
          style={{ width: 12, height: 12, background: colors.gold, transform: 'rotate(45deg)' }}
        />
        <div style={rule} />
      </div>
      <div style={{ fontSize: 96, letterSpacing: '0.28em', textTransform: 'uppercase' }}>
        Kaushal’s
      </div>
      <div
        style={{
          fontSize: 28,
          letterSpacing: '0.3em',
          textTransform: 'uppercase',
          color: colors['brown-soft'],
        }}
      >
        Indo-western womenswear
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
