import 'server-only';

import * as z from 'zod/mini';

/*
 * Zod schemas for server actions (server-only; clients use src/lib/validation.ts).
 * zod/mini keeps the client bundle small; the API is functional (checks, pipe).
 */

export const newsletterSchema = z.object({
  email: z.pipe(
    z.string().check(z.trim(), z.minLength(1, 'Enter your email address.')),
    z.email('Enter a valid email address.'),
  ),
});

export type NewsletterInput = z.infer<typeof newsletterSchema>;
