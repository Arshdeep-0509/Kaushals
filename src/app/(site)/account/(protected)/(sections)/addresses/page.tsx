import type { Metadata } from 'next';

import { AccountPageTitle } from '@/components/account/account-parts';
import { AddressBook } from '@/components/account/address-book';
import { getCustomer } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';
import { ROUTES } from '@/lib/constants';

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'Addresses',
    description: 'Your saved delivery addresses.',
    path: ROUTES.addresses,
    noindex: true,
  });
}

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
