import type { Metadata } from 'next';

import { accountCard, AccountPageTitle, AddressLines } from '@/components/account/account-parts';
import { getCustomer } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Addresses',
  robots: { index: false, follow: true },
};

/** Read-only for now: Prompt 26 adds the form, edit, delete and "Set as default". */
export default async function AddressesPage() {
  const customer = await getCustomer();
  if (!customer) return null; // signing out, see the layout
  return (
    <section className="flex flex-col gap-4">
      <AccountPageTitle title="Addresses" />
      {customer.addresses.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {customer.addresses.map((address) => (
            <li key={address.id} className={`${accountCard} p-[18px] text-brown md:p-6`}>
              {address.id === customer.defaultAddressId ? (
                <p className="mb-2 text-xs font-medium tracking-[0.16em] uppercase">Default</p>
              ) : null}
              <AddressLines address={address} />
            </li>
          ))}
        </ul>
      ) : (
        <p className={`${accountCard} px-6 py-12 text-center text-[15px] text-brown`}>
          No saved addresses yet.
        </p>
      )}
    </section>
  );
}
