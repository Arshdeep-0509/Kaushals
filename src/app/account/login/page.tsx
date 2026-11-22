import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <main className="container-site section-y">
      <h1 className="text-h1">Sign in</h1>
    </main>
  );
}
