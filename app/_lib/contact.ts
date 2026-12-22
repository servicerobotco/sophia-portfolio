/**
 * One source of truth for the booking form.
 *
 * The inbox and the length caps are imported by the server route, the client
 * dialog and the portfolio footer, so a change lands everywhere at once instead
 * of drifting between three hand-kept copies.
 */
export const CONTACT_EMAIL = "phiazen@gmail.com";

export const FIELD_LIMITS = {
  firstName: 80,
  lastName: 80,
  email: 254,
  phone: 40,
  company: 120,
  message: 3000,
  website: 200,
} as const;

export type ContactField = keyof typeof FIELD_LIMITS;
