import type { SocialNetwork } from '@/lib/constants';

/*
 * lucide-react 1.x no longer ships brand icons, so these are drawn here in the same
 * 24px grid and 1.4 stroke as the rest of the icon set.
 */
const paths: Record<SocialNetwork, React.ReactNode> = {
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </>
  ),
  facebook: (
    <path d="M14 21v-8h3l.5-3.5H14V7.6c0-1 .3-1.7 1.8-1.7H18V2.8A24 24 0 0 0 15.3 2.7C12.6 2.7 10.8 4.3 10.8 7.3v2.2H8V13h2.8v8" />
  ),
  pinterest: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M10.5 20.5 12.6 12M9.6 14.5c-.9-1.2-.8-3 .2-4.4 1.6-2.2 5.4-2.2 6.7.3 1.2 2.3-.2 6-2.6 6-1.6 0-2.2-1.3-1.8-2.6" />
    </>
  ),
  youtube: (
    <>
      <rect x="2.5" y="5.5" width="19" height="13" rx="3.5" />
      <path d="m10 9.2 5 2.8-5 2.8z" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M3.5 20.5 5 16.3A8.5 8.5 0 1 1 8 19.2z" />
      <path d="M9 8.5c0 3.3 3.2 6.5 6.5 6.5l1.2-1.5-2-1-1 .9a5 5 0 0 1-2.6-2.6l.9-1-1-2z" />
    </>
  ),
};

export function SocialIcon({ network, className }: { network: SocialNetwork; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className ?? 'size-5'}
    >
      {paths[network]}
    </svg>
  );
}
