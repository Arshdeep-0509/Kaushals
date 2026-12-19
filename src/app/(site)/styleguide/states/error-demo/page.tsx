import type { Metadata } from 'next';
import { Suspense } from 'react';
import { buildMetadata } from '@/lib/seo';
import { ROUTES } from '@/lib/constants';

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'Styleguide · Error demo',
    description: 'Throws on purpose to show the error page.',
    path: `${ROUTES.styleguide}/states/error-demo`,
    noindex: true,
  });
}

/*
 * Internal: /styleguide/states/error-demo?throw=1 throws while rendering, to see (and test)
 * the storefront error boundary, (site)/error.tsx. Without ?throw it renders a note.
 */
async function MaybeThrow({ searchParams }: PageProps<'/styleguide/states/error-demo'>) {
  const params = await searchParams;
  if (params.throw) throw new Error('Forced error (styleguide demo)');
  return (
    <p className="text-15 text-brown-soft">
      Add <code>?throw=1</code> to the URL to throw while rendering this page.
    </p>
  );
}

export default function ErrorDemo(props: PageProps<'/styleguide/states/error-demo'>) {
  return (
    <div className="container-site flex flex-col gap-3 py-16">
      <h1 className="text-h2 font-display text-brown">Error demo</h1>
      <Suspense fallback={null}>
        <MaybeThrow {...props} />
      </Suspense>
    </div>
  );
}
