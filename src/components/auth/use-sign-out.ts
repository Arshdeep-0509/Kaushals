'use client';

import * as React from 'react';

import { signOut } from '@/app/actions/auth';
import { notify } from '@/components/ui/notify';
import { markSignedOut, useSession } from '@/lib/auth/session-provider';
import { ROUTES } from '@/lib/constants';
import { useWishlist } from '@/lib/wishlist/wishlist-provider';

/**
 * Signs out from anywhere: home page, "You’ve signed out". Unsaved wishlist changes go to
 * the account first; then the list is cleared here, so the next person to sign in on a shared device
 * does not inherit it. If it cannot be saved, it stays on the device.
 *
 * Home is a full page load, not router.push: the router keeps visited pages in memory, and
 * account pages must not be one "Back" away. The toast is handed over with a flag that
 * SessionProvider reads on the next load.
 */
export function useSignOut() {
  const { setSession } = useSession();
  const wishlist = useWishlist();
  const [pending, setPending] = React.useState(false);

  const run = async () => {
    setPending(true);
    try {
      const { clearDevice } = await wishlist.handOverToAccount();
      await signOut();
      setSession(null);
      clearDevice();
      markSignedOut();
      window.location.assign(ROUTES.home); // stays pending until the page is replaced
    } catch {
      setPending(false);
      notify('Could not sign you out', { description: 'Please try again.' });
    }
  };

  return { signOut: () => void run(), pending };
}
