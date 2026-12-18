'use client';

import * as React from 'react';

import { Button } from './button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from './dialog';

/**
 * Confirmation for destructive actions (delete an address, clear the wishlist, remove all).
 * The safe choice comes first and takes the initial focus; the destructive one is the
 * primary button and names the action ("Delete address", not "OK").
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  /** Where focus goes on close, e.g. when the trigger is removed by the action. */
  onCloseAutoFocus?: (event: Event) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        role="alertdialog"
        className="max-w-[440px] gap-4 md:max-w-[440px] lg:p-10"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogTitle className="font-display text-2xl font-normal text-brown">{title}</DialogTitle>
        {description ? (
          <DialogDescription className="text-[15px] text-brown-soft">
            {description}
          </DialogDescription>
        ) : null}
        <div className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:justify-end">
          <DialogClose asChild>
            <Button variant="outline" className="h-12 px-6">
              {cancelLabel}
            </Button>
          </DialogClose>
          <Button onClick={onConfirm} className="h-12 px-6">
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
