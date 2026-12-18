'use client';

import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { ALL, type ConsentCategory, type ConsentChoice } from '@/lib/consent';

const CATEGORIES: { id: 'necessary' | ConsentCategory; title: string; body: string }[] = [
  {
    id: 'necessary',
    title: 'Necessary',
    body: 'Keep your bag, wishlist and sign-in working. Always on.',
  },
  {
    id: 'analytics',
    title: 'Analytics',
    body: 'Help us understand which pages and pieces people visit, so we can improve the store.',
  },
  {
    id: 'marketing',
    title: 'Marketing',
    body: 'Let us measure our ads and show you relevant ones on other sites.',
  },
];

export function ConsentDialog({
  open,
  onOpenChange,
  initial,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: ConsentChoice;
  onSave: (choice: ConsentChoice) => void;
}) {
  const [choice, setChoice] = React.useState(initial);

  // Each opening starts from the stored choice.
  const [lastOpen, setLastOpen] = React.useState(open);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) setChoice(initial);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[520px] gap-5 md:max-w-[520px] lg:p-10">
        <DialogTitle className="font-display text-2xl font-normal text-brown">
          Cookie preferences
        </DialogTitle>
        <DialogDescription className="text-[15px] text-brown-soft">
          Choose which cookies we may use. You can change this any time from the footer.
        </DialogDescription>
        <ul className="flex flex-col divide-y divide-gold-soft border-y border-gold-soft">
          {CATEGORIES.map(({ id, title, body }) => {
            const switchId = `consent-${id}`;
            return (
              <li key={id} className="flex items-start justify-between gap-5 py-4">
                <div className="flex flex-col gap-1">
                  <label htmlFor={switchId} className="text-[15px] font-medium text-brown">
                    {title}
                  </label>
                  <p id={`${switchId}-body`} className="text-sm text-brown-soft">
                    {body}
                  </p>
                </div>
                <Switch
                  id={switchId}
                  aria-describedby={`${switchId}-body`}
                  checked={id === 'necessary' ? true : choice[id]}
                  disabled={id === 'necessary'}
                  onCheckedChange={(checked) => {
                    if (id !== 'necessary') setChoice((c) => ({ ...c, [id]: checked }));
                  }}
                  className="mt-0.5"
                />
              </li>
            );
          })}
        </ul>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onSave(choice)} className="h-12 px-6">
            Save choices
          </Button>
          <Button onClick={() => onSave(ALL)} className="h-12 px-6">
            Accept all
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
