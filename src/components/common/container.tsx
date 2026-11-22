import * as React from 'react';

import { cn } from '@/lib/utils';

type ContainerProps = React.HTMLAttributes<HTMLElement> & {
  as?: 'div' | 'section' | 'main';
  /** Drop side padding below md (full-bleed images, rails). */
  bleed?: boolean;
};

/** Max-width 1440 content column with the brand side gutters (20 / 32 / 40px). */
export function Container({ as: Tag = 'div', bleed = false, className, ...props }: ContainerProps) {
  return <Tag className={cn('container-site', bleed && 'max-md:px-0!', className)} {...props} />;
}
