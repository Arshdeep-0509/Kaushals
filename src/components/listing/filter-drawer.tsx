'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { selectedValues } from '@/lib/listing/state';

import { FilterGroupView } from './filter-group-view';
import { AnimatedCount, SheetFooterActions, SheetTopBar } from './filter-sheet-parts';
import type { FilterSheetController } from './use-filter-sheet';

/**
 * Tablet filters (md to lg): a 400px drawer from the left. One group open at a time,
 * Colour first. Changes are staged; "Show N items" applies them.
 */
export function FilterDrawer({ sheet }: { sheet: FilterSheetController }) {
  const { staged } = sheet;
  const firstOpen = staged.groups.some((g) => g.id === sheet.initialGroup)
    ? sheet.initialGroup
    : staged.groups[0]?.id;
  const items = `${staged.total} ${staged.total === 1 ? 'item' : 'items'}`;

  return (
    <Sheet open={sheet.open} onOpenChange={sheet.onOpenChange}>
      <SheetContent
        side="left"
        showCloseButton={false}
        aria-describedby={undefined}
        onCloseAutoFocus={sheet.onCloseAutoFocus}
        className="w-[400px] max-w-[calc(100vw-3rem)] bg-white"
      >
        <SheetTopBar
          title="Filters"
          closeLabel="Close filters"
          className="h-18 pl-6 [&_h2]:text-sm"
        />

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6">
          <Accordion type="single" collapsible defaultValue={firstOpen}>
            {staged.groups.map((group) => {
              const count = selectedValues(staged.staged, group.id).length;
              return (
                <AccordionItem key={group.id} value={group.id} className="border-gold-soft">
                  <AccordionTrigger className="min-h-14 py-0 text-[13px] tracking-[0.18em]">
                    <span>
                      {group.label}
                      {count > 0 ? (
                        <span className="ml-2 tracking-normal text-sale">
                          ({count}
                          <span className="sr-only"> selected</span>)
                        </span>
                      ) : null}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-3.5">
                    <FilterGroupView
                      group={group}
                      state={staged.staged}
                      actions={staged.actions}
                      density="touch"
                    />
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </div>

        <SheetFooterActions
          onClear={staged.clearAll}
          onApply={sheet.apply}
          busy={staged.counting}
          announcement={`Show ${items}`}
          className="px-6 pt-4 pb-6"
        >
          Show <AnimatedCount value={staged.total} counting={staged.counting} />{' '}
          {staged.total === 1 ? 'item' : 'items'}
        </SheetFooterActions>
      </SheetContent>
    </Sheet>
  );
}
