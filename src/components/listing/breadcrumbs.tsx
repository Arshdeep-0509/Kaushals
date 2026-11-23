import { Fragment } from 'react';
import Link from 'next/link';

import { JsonLd } from '@/components/common/json-ld';
import { cn } from '@/lib/utils';

export type BreadcrumbItem = { label: string; href: string };

type BreadcrumbsProps = {
  /** Home first, current page last. */
  items: BreadcrumbItem[];
  /** Absolute site origin for the BreadcrumbList JSON-LD. */
  siteUrl: string;
  className?: string;
};

/** "Home / Shop / Kurti" trail plus BreadcrumbList structured data. */
export function Breadcrumbs({ items, siteUrl, className }: BreadcrumbsProps) {
  const base = siteUrl.replace(/\/$/, '');

  return (
    <>
      <nav aria-label="Breadcrumb" className={cn('text-[13px] text-brown-soft', className)}>
        <ol className="flex flex-wrap items-center gap-2">
          {items.map((item, index) => {
            const current = index === items.length - 1;
            return (
              <Fragment key={item.href}>
                {index > 0 ? <li aria-hidden>/</li> : null}
                <li>
                  {current ? (
                    <span aria-current="page" className="text-brown">
                      {item.label}
                    </span>
                  ) : (
                    <Link
                      href={item.href}
                      className="inline-flex min-h-6 items-center hover:text-brown"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              </Fragment>
            );
          })}
        </ol>
      </nav>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.label,
            item: `${base}${item.href}`,
          })),
        }}
      />
    </>
  );
}
