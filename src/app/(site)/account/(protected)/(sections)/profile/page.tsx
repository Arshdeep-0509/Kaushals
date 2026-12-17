import type { Metadata } from 'next';

import { AccountPageTitle } from '@/components/account/account-parts';
import { ProfileSettings } from '@/components/account/profile-form';
import { getCustomer } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Profile',
  robots: { index: false, follow: true },
};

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
