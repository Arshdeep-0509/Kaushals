/** Who is signed in. Client-safe: this is all the browser ever learns about the session. */
export type Session = {
  customerId: string;
  email: string;
  firstName: string;
};

export const CODE_LENGTH = 6;
export const RESEND_SECONDS = 30;
