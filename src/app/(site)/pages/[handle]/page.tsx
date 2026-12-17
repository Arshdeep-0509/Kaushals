import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';

import { ContentPage } from '@/components/pages/content-page';
import { Skeleton } from '@/components/ui/skeleton';
import { INFO_PAGES, ROUTES, type InfoPageHandle } from '@/lib/constants';
import { getPage } from '@/lib/data';

type Props = PageProps<'/pages/[handle]'>;

/** Every content page is prerendered. /pages/contact has its own route. */
export function generateStaticParams() {
  return INFO_PAGES.map(({ handle }) => ({ handle }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getPage((await params).handle);
  if (!page) return {};
  return {
    title: page.seo.title,
    description: page.seo.description,
    alternates: { canonical: ROUTES.page(page.handle as InfoPageHandle) },
  };
}

async function InfoPageBody({ params }: Props) {
  const page = await getPage((await params).handle);
  if (!page) notFound();
  return <ContentPage page={page} />;
}

function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading page">
      <div className="flex flex-col items-center gap-4 border-b border-gold-soft bg-white px-5 pt-9 pb-7 md:pt-14 md:pb-10">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-10 w-72 max-w-full" />
      </div>
      <div className="mx-auto flex max-w-[680px] flex-col gap-4 px-5 py-10">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-5" />
        ))}
      </div>
    </div>
  );
}

export default function InfoPage(props: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <InfoPageBody {...props} />
    </Suspense>
  );
}
