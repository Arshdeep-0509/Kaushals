'use client';

import * as React from 'react';
import { Plus } from 'lucide-react';

import { deleteAddress, setDefaultAddress, type AccountResult } from '@/app/actions/account';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { notify } from '@/components/ui/notify';
import type { Address } from '@/lib/account/types';
import { cn } from '@/lib/utils';

import { accountCard, accountLink, AddressLines } from './account-parts';
import { AddressSheet } from './address-form';

type Book = { addresses: Address[]; defaultId: string | null };
type Change = { type: 'delete' | 'default'; id: string };

/** What the server will do, shown at once. */
function applyChange(book: Book, { type, id }: Change): Book {
  if (type === 'default') return { ...book, defaultId: id };
  const addresses = book.addresses.filter((a) => a.id !== id);
  return {
    addresses,
    defaultId: book.defaultId === id ? (addresses[0]?.id ?? null) : book.defaultId,
  };
}

function AddressCard({
  address,
  isDefault,
  onEdit,
  onDelete,
  onMakeDefault,
}: {
  address: Address;
  isDefault: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onMakeDefault: () => void;
}) {
  const link = cn(accountLink, 'cursor-pointer');
  // Every card has the same buttons: say which address each one is for.
  const which = (
    <span className="sr-only">
      : {address.firstName}, {address.address1}
    </span>
  );
  return (
    <li className={cn(accountCard, 'flex flex-col gap-3 p-[18px] text-brown md:p-[22px]')}>
      {isDefault ? (
        <Badge variant="outline" className="self-start">
          Default
        </Badge>
      ) : null}
      <AddressLines address={address} className="break-words" />
      <div className="mt-auto flex flex-wrap gap-x-5">
        <button type="button" aria-haspopup="dialog" onClick={onEdit} className={link}>
          Edit{which}
        </button>
        <button type="button" aria-haspopup="dialog" onClick={onDelete} className={link}>
          Delete{which}
        </button>
        {isDefault ? null : (
          <button type="button" onClick={onMakeDefault} className={link}>
            Set as default{which}
          </button>
        )}
      </div>
    </li>
  );
}

/**
 * Saved addresses: cards with Edit, Delete (asks first) and "Set as default", plus an "Add
 * new address" tile. Deleting and changing the default show at once and roll back if the
 * server refuses; the page's own data arrives with the action's response.
 */
export function AddressBook({ addresses, defaultId }: Book) {
  const [book, change] = React.useOptimistic({ addresses, defaultId }, applyChange);
  const [, startTransition] = React.useTransition();
  /** undefined: closed. null: adding. */
  const [editing, setEditing] = React.useState<Address | null | undefined>(undefined);
  // Keeps the sheet's content while it slides out.
  const [sheetFor, setSheetFor] = React.useState<{ address: Address | null; key: number }>({
    address: null,
    key: 0,
  });
  const [deleting, setDeleting] = React.useState<Address | null>(null);
  const openerRef = React.useRef<HTMLElement | null>(null);
  const addRef = React.useRef<HTMLButtonElement>(null);

  const openSheet = (address: Address | null) => {
    openerRef.current = document.activeElement as HTMLElement | null;
    setSheetFor((current) => ({ address, key: current.key + 1 }));
    setEditing(address);
  };
  /** Back to the button that opened it, or to "Add" when that button has gone. */
  const returnFocus = (event: Event) => {
    event.preventDefault();
    const opener = openerRef.current;
    (opener?.isConnected ? opener : addRef.current)?.focus();
  };

  const run = (
    next: Change,
    call: () => Promise<AccountResult>,
    success: string,
    failure: string,
  ) =>
    startTransition(async () => {
      change(next);
      const result = await call().catch(() => ({ ok: false as const, error: 'Please try again.' }));
      if (result.ok) notify(success);
      else notify(failure, { description: result.error });
    });

  const makeDefault = (id: string) =>
    run(
      { type: 'default', id },
      () => setDefaultAddress(id),
      'Default address changed',
      'Could not change the default address',
    );

  const confirmDelete = () => {
    if (!deleting) return;
    const { id } = deleting;
    setDeleting(null);
    run(
      { type: 'delete', id },
      () => deleteAddress(id),
      'Address deleted',
      'Could not delete the address',
    );
  };

  const addTile = (
    <button
      ref={addRef}
      type="button"
      aria-haspopup="dialog"
      onClick={() => openSheet(null)}
      className={cn(
        'flex w-full cursor-pointer items-center justify-center gap-2.5 border border-dashed border-line text-[15px] text-brown transition-colors duration-(--duration-fast) ease-luxe hover:border-brown hover:bg-white',
        book.addresses.length
          ? 'h-full min-h-24 flex-col p-6 md:min-h-[220px]'
          : 'mx-auto min-h-13 max-w-[300px] px-6',
      )}
    >
      <Plus className="size-5 text-gold-deep" strokeWidth={1.4} aria-hidden />
      Add new address
    </button>
  );

  return (
    <>
      {book.addresses.length ? (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {book.addresses.map((address) => (
            <AddressCard
              key={address.id}
              address={address}
              isDefault={address.id === book.defaultId}
              onEdit={() => openSheet(address)}
              onDelete={() => setDeleting(address)}
              onMakeDefault={() => makeDefault(address.id)}
            />
          ))}
          <li>{addTile}</li>
        </ul>
      ) : (
        <div className={cn(accountCard, 'flex flex-col gap-5 px-6 py-12 text-center text-brown')}>
          <p className="font-display text-[22px]">No saved addresses yet</p>
          {addTile}
        </div>
      )}

      <AddressSheet
        key={sheetFor.key}
        open={editing !== undefined}
        onOpenChange={(open) => {
          if (!open) setEditing(undefined);
        }}
        address={sheetFor.address}
        isDefault={sheetFor.address !== null && sheetFor.address.id === book.defaultId}
        isFirst={sheetFor.address === null && book.addresses.length === 0}
        returnFocus={returnFocus}
      />

      <Dialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent
          className="max-w-[440px]"
          onCloseAutoFocus={(event) => {
            // The card (and its Delete button) may be gone.
            event.preventDefault();
            addRef.current?.focus();
          }}
        >
          <DialogTitle className="font-display text-2xl font-normal text-brown">
            Delete this address?
          </DialogTitle>
          <DialogDescription className="text-[15px] text-brown-soft">
            {deleting ? `${deleting.address1}, ${deleting.city} ${deleting.zip}` : ''}
          </DialogDescription>
          <div className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:justify-end">
            <DialogClose asChild>
              <Button variant="outline" className="h-12 px-6">
                Keep it
              </Button>
            </DialogClose>
            <Button onClick={confirmDelete} className="h-12 px-6">
              Delete address
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
