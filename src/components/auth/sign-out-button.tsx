'use client';

import { Button } from '@/components/ui/button';

import { useSignOut } from './use-sign-out';

export function SignOutButton({ className }: { className?: string }) {
  const { signOut, pending } = useSignOut();
  return (
    <Button
      variant="outline"
      onClick={signOut}
      disabled={pending}
      aria-busy={pending || undefined}
      className={className}
    >
      Sign out
    </Button>
  );
}
