import { Suspense } from 'react';
import { notFound } from 'next/navigation';

import { Skeleton } from '@/components/ui/skeleton';
import { INFO_PAGES } from '@/lib/constants';

export function generateStaticParams() {
  return INFO_PAGES.map(({ handle }) => ({ handle }));
}

async function InfoPageStub({ params }: Pick<PageProps<'/pages/[handle]'>, 'params'>) {
  const { handle } = await params;
  const page = INFO_PAGES.find((p) => p.handle === handle);
  if (!page) notFound();

  return <h1 className="text-h1">{page.title}</h1>;
}

export default function InfoPage({ params }: PageProps<'/pages/[handle]'>) {
  return (
    <main className="container-site section-y">
      <Suspense fallback={<Skeleton className="h-11 w-56" />}>
        <InfoPageStub params={params} />
      </Suspense>
    </main>
  );
}
