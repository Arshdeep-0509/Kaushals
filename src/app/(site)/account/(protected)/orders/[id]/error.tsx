'use client';

import * as React from 'react';

import { AccountError } from '@/components/account/account-error';

export default function OrderError(props: React.ComponentProps<typeof AccountError>) {
  return (
    <div className="container-site py-10 md:py-16">
      <AccountError {...props} />
    </div>
  );
}
