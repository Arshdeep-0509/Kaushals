'use client';

import { Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';

/** Opens the browser's print dialog, which can also save the page as a PDF. */
export function PrintButton() {
  return (
    <Button onClick={() => window.print()} className="h-13 px-6">
      <Printer className="size-[18px]" strokeWidth={1.4} aria-hidden />
      Print or save as PDF
    </Button>
  );
}
