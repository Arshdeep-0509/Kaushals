import type { Metadata } from 'next';

import { LoginForm } from '@/components/auth/login-form';
import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { buildMetadata } from '@/lib/seo';
import { ROUTES } from '@/lib/constants';

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'Sign in',
    description: 'Sign in with a one-time code sent to your email.',
    path: ROUTES.login,
    noindex: true,
  });
}

/**
 * Sign in: email, then a 6-digit code. Signed-in visitors never get here (src/proxy.ts).
 * lg: 4:5 image beside the form (max 520px); md: two equal columns; mobile: an image strip.
 */
export default function LoginPage() {
  return (
    <div className="md:mx-auto md:grid md:max-w-[1440px] md:grid-cols-2 md:items-center md:gap-10 md:px-8 md:pt-12 md:pb-18 lg:flex lg:gap-12 lg:px-10 lg:pt-16 lg:pb-24">
      <ImagePlaceholder
        ratio="390/200"
        label="Editorial image · 390×200"
        decorative
        className="md:hidden"
      />
      {/* 4:5 until that would outgrow the screen. */}
      <div className="hidden md:block lg:flex-[1_1_420px]">
        <ImagePlaceholder
          ratio="4/5"
          label="Editorial image · 4:5"
          decorative
          className="w-full lg:max-h-[680px]"
        />
      </div>
      <div className="px-5 pt-8 pb-10 md:p-0 lg:max-w-[520px] lg:flex-[1_1_380px] lg:px-12">
        <LoginForm />
      </div>
    </div>
  );
}
