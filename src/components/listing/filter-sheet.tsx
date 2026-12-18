'use client';

import * as React from 'react';
import { Tabs as TabsPrimitive } from 'radix-ui';

import { Sheet, SheetContent } from '@/components/ui/sheet';
import { selectedValues } from '@/lib/listing/state';

import { FilterGroupView } from './filter-group-view';
import { AnimatedCount, SheetFooterActions, SheetTopBar } from './filter-sheet-parts';
import type { FilterSheetController } from './use-filter-sheet';

/**
 * Mobile filters (< md): a full-screen sheet with two panes, group tabs on the left
 * (140px, ivory) and the active group's options on the right. Changes are staged; Apply
 * writes them to the URL.
 */
export function FilterSheet({ sheet }: { sheet: FilterSheetController }) {
  const { staged } = sheet;
  const defaultTab = staged.groups.some((g) => g.id === sheet.initialGroup)
    ? sheet.initialGroup
    : (staged.groups[0]?.id ?? '');
  const [tab, setTab] = React.useState(defaultTab);
  // Reset to the default tab on every open.
  const [wasOpen, setWasOpen] = React.useState(sheet.open);
  if (sheet.open !== wasOpen) {
    setWasOpen(sheet.open);
    if (sheet.open) setTab(defaultTab);
  }
  const active = staged.groups.some((g) => g.id === tab) ? tab : defaultTab;

  return (
    <Sheet open={sheet.open} onOpenChange={sheet.onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        aria-describedby={undefined}
        onCloseAutoFocus={sheet.onCloseAutoFocus}
        className="h-dvh w-full max-w-none bg-white shadow-none"
      >
        <SheetTopBar title="Filters" closeLabel="Close filters" className="h-15 pl-4" />

        <TabsPrimitive.Root
          orientation="vertical"
          value={active}
          onValueChange={setTab}
          className="flex min-h-0 flex-1"
        >
          <TabsPrimitive.List
            aria-label="Filter groups"
            className="flex w-[140px] shrink-0 flex-col overflow-y-auto overscroll-contain bg-ivory"
          >
            {staged.groups.map((group) => {
              const count = selectedValues(staged.staged, group.id).length;
              return (
                <TabsPrimitive.Trigger
                  key={group.id}
                  value={group.id}
                  className="flex min-h-13 shrink-0 cursor-pointer items-center justify-between gap-2 border-l-3 border-transparent px-3 text-left text-sm text-brown data-[state=active]:border-gold data-[state=active]:bg-white data-[state=active]:font-medium"
                >
                  {group.label}
                  {count > 0 ? (
                    <span className="text-xs text-sale">
                      {count}
                      <span className="sr-only"> selected</span>
                    </span>
                  ) : null}
                </TabsPrimitive.Trigger>
              );
            })}
          </TabsPrimitive.List>

          {staged.groups.map((group) => (
            <TabsPrimitive.Content
              key={group.id}
              value={group.id}
              className="min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 py-2 outline-none"
            >
              <FilterGroupView
                group={group}
                state={staged.staged}
                actions={staged.actions}
                density="touch"
              />
            </TabsPrimitive.Content>
          ))}
        </TabsPrimitive.Root>

        <SheetFooterActions
          onClear={staged.clearAll}
          onApply={sheet.apply}
          busy={staged.counting}
          announcement={`Apply, show ${staged.total} ${staged.total === 1 ? 'piece' : 'pieces'}`}
          className="px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)]"
        >
          Apply
          <span aria-hidden className="text-ivory/60">
            ·
          </span>
          <AnimatedCount value={staged.total} counting={staged.counting} />
          <span className="sr-only">{staged.total === 1 ? 'piece' : 'pieces'}</span>
        </SheetFooterActions>
      </SheetContent>
    </Sheet>
  );
}
