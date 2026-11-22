import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/constants';

export default function NotFound() {
  return (
    <main className="container-site section-y">
      <h1 className="text-h1">This page has slipped away</h1>
      <Button asChild variant="outline" className="mt-8">
        <Link href={ROUTES.home}>Back to home</Link>
      </Button>
    </main>
  );
}
