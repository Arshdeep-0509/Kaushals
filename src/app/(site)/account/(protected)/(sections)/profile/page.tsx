import type { Metadata } from 'next';

import { AccountPageTitle } from '@/components/account/account-parts';
import { ProfileSettings } from '@/components/account/profile-form';
import { getCustomer } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';
import { ROUTES } from '@/lib/constants';

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'Profile',
    description: 'Your name, contact details and preferences.',
    path: ROUTES.profile,
    noindex: true,
  });
}

export default async function ProfilePage() {
  const customer = await getCustomer();
  if (!customer) return null; // signing out, see the layout
  return (
    <section className="flex flex-col gap-4">
      <AccountPageTitle title="Profile" />
      <ProfileSettings customer={customer} />
    </section>
  );
}
