import type { Metadata } from 'next';

import { AccountPageTitle } from '@/components/account/account-parts';
import { AddressBook } from '@/components/account/address-book';
import { getCustomer } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Addresses',
  robots: { index: false, follow: true },
};

export default async function AddressesPage() {
  const customer = await getCustomer();
  if (!customer) return null; // signing out, see the layout
  return (
    <section className="flex flex-col gap-4">
      <AccountPageTitle title="Addresses" />
      <AddressBook addresses={customer.addresses} defaultId={customer.defaultAddressId} />
    </section>
  );
}
