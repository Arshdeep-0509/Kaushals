import type { Metadata } from 'next';

import { accountCard, AccountPageTitle } from '@/components/account/account-parts';
import { getCustomer } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Profile',
  robots: { index: false, follow: true },
};

/** Read-only for now: Prompt 26 adds editing and preferences. */
export default async function ProfilePage() {
  const customer = await getCustomer();
  if (!customer) return null; // signing out, see the layout
  const rows = [
    ['Name', [customer.firstName, customer.lastName].filter(Boolean).join(' ')],
    ['Email', customer.email],
    ['Phone', customer.phone ? `+91 ${customer.phone}` : 'Not added'],
  ] as const;
  return (
    <section className="flex flex-col gap-4">
      <AccountPageTitle title="Profile" />
      <dl className={`${accountCard} flex max-w-[560px] flex-col gap-4 p-[18px] text-brown md:p-6`}>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[13px] text-brown-soft">{label}</dt>
            <dd className="text-[15px] break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
