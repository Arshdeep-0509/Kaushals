import type { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Styleguide · Error demo',
  robots: { index: false, follow: false },
};

/*
 * Internal: /styleguide/states/error-demo?throw=1 throws while rendering, to see (and test)
 * the storefront error boundary, (site)/error.tsx. Without ?throw it renders a note.
 */
async function MaybeThrow({ searchParams }: PageProps<'/styleguide/states/error-demo'>) {
  const params = await searchParams;
  if (params.throw) throw new Error('Forced error (styleguide demo)');
  return (
    <p className="text-[15px] text-brown-soft">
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
