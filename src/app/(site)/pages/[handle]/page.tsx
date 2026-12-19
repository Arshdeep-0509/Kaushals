import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';

import { ContentPage } from '@/components/pages/content-page';
import { ContentPageSkeleton } from '@/components/pages/page-skeletons';
import { INFO_PAGES, ROUTES, type InfoPageHandle } from '@/lib/constants';
import { getPage } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';

type Props = PageProps<'/pages/[handle]'>;

/** Every content page is prerendered. /pages/contact has its own route. */
export function generateStaticParams() {
  return INFO_PAGES.map(({ handle }) => ({ handle }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getPage((await params).handle);
  if (!page) return {};
  return buildMetadata({
    title: page.seo.title,
    description: page.seo.description,
    path: ROUTES.page(page.handle as InfoPageHandle),
    type: 'article',
  });
}

async function InfoPageBody({ params }: Props) {
  const page = await getPage((await params).handle);
  if (!page) notFound();
  return <ContentPage page={page} />;
}

export default function InfoPage(props: Props) {
  return (
    <Suspense fallback={<ContentPageSkeleton />}>
      <InfoPageBody {...props} />
    </Suspense>
  );
}
