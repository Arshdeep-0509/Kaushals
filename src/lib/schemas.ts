import { z } from 'zod';

/* Form schemas shared by client forms (react-hook-form) and server actions. */

export const newsletterSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email address.')
    .pipe(z.email('Enter a valid email address.')),
});

export type NewsletterInput = z.infer<typeof newsletterSchema>;
