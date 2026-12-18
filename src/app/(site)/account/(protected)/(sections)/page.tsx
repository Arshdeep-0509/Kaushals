import type { Metadata } from 'next';

import { AccountOverview } from '@/components/account/overview';
import { getCustomer, getOrders } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';
import { ROUTES } from '@/lib/constants';

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'My account',
    description: 'Your orders, addresses and details.',
    path: ROUTES.account,
    noindex: true,
  });
}

/** Overview. Streams in behind loading.tsx (it reads the session). */
export default async function AccountPage() {
  const [customer, recent] = await Promise.all([getCustomer(), getOrders({ first: 3 })]);
  if (!customer) return null; // signing out, see the layout
  return <AccountOverview customer={customer} orders={recent?.orders ?? []} />;
}
