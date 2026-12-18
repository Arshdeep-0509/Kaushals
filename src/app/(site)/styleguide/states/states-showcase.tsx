'use client';

import * as React from 'react';

import { AccountError } from '@/components/account/account-error';
import { EmptyBag } from '@/components/cart/cart-page';
import { ErrorState } from '@/components/common/error-state';
import { ConsentCard, useConsent } from '@/components/layout/consent';
import { CollectionEmpty, NoMatches } from '@/components/listing/listing-empty';
import { SearchNoResults } from '@/components/search/search-no-results';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FormAlert } from '@/components/ui/form-alert';
import { EmptyState as WishlistEmpty } from '@/components/wishlist/wishlist-page';
import { ROUTES } from '@/lib/constants';
import { toast } from '@/lib/toast';
import type { ProductCardData } from '@/lib/types';

const noop = () => {};

function Frame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="text-label text-brown">{title}</figcaption>
      <div className="overflow-hidden border border-dashed border-line bg-ivory p-4 md:p-6">
        {children}
      </div>
    </figure>
  );
}

export function EmptyStates({ bestsellers }: { bestsellers: ProductCardData[] }) {
  return (
    <div className="flex flex-col gap-10">
      <Frame title="Search · no results">
        <SearchNoResults query="velvet cape" popular={bestsellers} />
      </Frame>
      <Frame title="Listing · no filter matches">
        <NoMatches
          suggestion={{ chip: { group: 'colour', value: 'ivory', label: 'Ivory' }, total: 6 }}
          onRemove={noop}
          onClearAll={noop}
        />
      </Frame>
      <Frame title="Listing · empty collection">
        <CollectionEmpty />
      </Frame>
      <Frame title="Bag · empty">
        <EmptyBag bestsellers={bestsellers} />
      </Frame>
      <Frame title="Wishlist · empty">
        <WishlistEmpty bestsellers={bestsellers} />
      </Frame>
    </div>
  );
}

export function ErrorPanels() {
  return (
    <div className="flex flex-col gap-10">
      <Frame title="ErrorState · app/error.tsx, (site)/error.tsx">
        <ErrorState
          heading="h3"
          retry={noop}
          secondary={{ href: ROUTES.home, label: 'Back to home' }}
        />
      </Frame>
      <Frame title="ErrorState · products/[handle]/error.tsx">
        <ErrorState
          heading="h3"
          retry={noop}
          title="We couldn’t load this piece"
          message="Your bag and wishlist are safe. Please try again, or keep browsing."
          secondary={{ href: ROUTES.shop, label: 'Browse all products' }}
        />
      </Frame>
      <Frame title="AccountError · account sections and order detail">
        <AccountError error={new Error('Example')} retry={noop} />
      </Frame>
      <Frame title="FormAlert · a failed server action, inline (paired with toast.error)">
        <FormAlert message="Your profile was not saved. Please try again." />
      </Frame>
    </div>
  );
}

export function Interactive() {
  const { consent, openPreferences } = useConsent();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const piece = { title: 'Ivory Chikankari Kurta' };

  const presets: { label: string; run: () => void }[] = [
    { label: 'success', run: () => toast.success('Profile updated') },
    { label: 'error', run: () => toast.error('Could not save the address', 'Please try again.') },
    { label: 'info', run: () => toast.info('New code sent') },
    {
      label: 'addedToBag',
      run: () => toast.addedToBag(piece, { colour: 'Ivory', size: 'M' }, noop),
    },
    { label: 'savedToWishlist', run: () => toast.savedToWishlist(noop) },
    { label: 'removedWithUndo', run: () => toast.removedWithUndo('Removed from wishlist', noop) },
    { label: 'offline', run: () => toast.offline('bag') },
    { label: 'backOnline', run: () => toast.backOnline() },
  ];

  return (
    <div className="flex flex-col gap-10">
      <Frame title="Consent · banner card (bar above the tab bar on mobile)">
        <ConsentCard onAcceptAll={noop} onNecessary={noop} onPreferences={openPreferences} />
        <p className="mt-4 text-sm text-brown-soft">
          Stored choice:{' '}
          <code className="text-brown">{consent ? JSON.stringify(consent) : 'none yet'}</code>
        </p>
      </Frame>
      <Frame title="Consent · preferences dialog">
        <Button variant="outline" onClick={openPreferences} aria-haspopup="dialog">
          Open cookie preferences
        </Button>
      </Frame>
      <Frame title="ConfirmDialog">
        <Button variant="outline" onClick={() => setConfirmOpen(true)} aria-haspopup="dialog">
          Delete an address
        </Button>
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Delete this address?"
          description="12 Lodhi Road, New Delhi 110003"
          cancelLabel="Keep it"
          confirmLabel="Delete address"
          onConfirm={() => setConfirmOpen(false)}
        />
      </Frame>
      <Frame title="Toast presets (lib/toast.ts)">
        <div className="flex flex-wrap gap-2.5">
          {presets.map(({ label, run }) => (
            <Button key={label} variant="outline" size="sm" onClick={run}>
              {label}
            </Button>
          ))}
        </div>
      </Frame>
    </div>
  );
}
