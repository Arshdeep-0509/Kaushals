import type { Metadata } from 'next';

import { AccountOverview } from '@/components/account/overview';
import { getCustomer, getOrders } from '@/lib/data';

export const metadata: Metadata = {
  title: 'My account',
  robots: { index: false, follow: true },
};

/** Overview. Streams in behind loading.tsx (it reads the session). */
export default async function AccountPage() {
  const [customer, recent] = await Promise.all([getCustomer(), getOrders({ first: 3 })]);
  if (!customer) return null; // signing out, see the layout
  return <AccountOverview customer={customer} orders={recent?.orders ?? []} />;
}
