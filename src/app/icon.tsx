import { ImageResponse } from 'next/og';

import { colors } from '@/lib/design-tokens';

/*
 * Placeholder favicon: a brown Playfair-style "K" monogram on ivory. Generated at build
 * from the design tokens; replace with the real monogram when the logo is final.
 */
export const size = { width: 64, height: 64 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: colors.ivory,
        color: colors.brown,
        fontSize: 48,
        fontFamily: 'Georgia, serif',
        fontStyle: 'italic',
      }}
    >
      K
    </div>,
    size,
  );
}
