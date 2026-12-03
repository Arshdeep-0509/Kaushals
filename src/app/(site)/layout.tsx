import { SiteFrame } from '@/components/layout/site-frame';

/** Every storefront page: header, footer, tab bar and overlays. Checkout lives outside it. */
export default function SiteLayout({ children }: LayoutProps<'/'>) {
  return <SiteFrame>{children}</SiteFrame>;
}
