import { Suspense } from 'react';

import { AccountBreadcrumbs, AccountNav, RoutedAccountNav } from '@/components/account/account-nav';
import { Skeleton } from '@/components/ui/skeleton';
import { getCustomer } from '@/lib/data';

/**
 * Signed-out visitors never reach these pages (src/proxy.ts). While signing out the page
 * renders once more without a session: it shows nothing rather than redirecting, because
 * the browser is already on its way to the home page.
 */
async function Greeting() {
  const customer = await getCustomer();
  if (!customer) return null;
  return (
    <h1 className="font-display text-38 leading-tight break-words text-brown lg:text-fluid-32-44">
      Hello, <em className="italic">{customer.firstName}</em>
    </h1>
  );
}

/**
 * The account sections. (An order has its own frame: ../orders/[id].) lg: greeting, then a sidebar beside the page. md: greeting, then tabs.
 * Mobile: just the page (the overview has its own greeting, sub-pages a back link).
 */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-site pt-7 pb-10 md:pt-10 md:pb-16 lg:pt-14 lg:pb-24">
      <div className="mb-7 hidden flex-col gap-2 md:flex lg:mb-10 lg:gap-2.5">
        <Suspense fallback={<div className="h-6" />}>
          <AccountBreadcrumbs className="mb-2" />
        </Suspense>
        <p className="text-eyebrow text-brown-soft md:text-xs">My account</p>
        <Suspense fallback={<Skeleton className="h-[46px] w-64" />}>
          <Greeting />
        </Suspense>
      </div>
      <div className="md:flex md:flex-col md:gap-7 lg:flex-row lg:items-start lg:gap-12">
        <Suspense fallback={<AccountNav />}>
          <RoutedAccountNav />
        </Suspense>
        <div className="min-w-0 lg:flex-[999_1_560px]">{children}</div>
      </div>
    </div>
  );
}
