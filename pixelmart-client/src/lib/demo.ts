/**
 * Demo accounts for examination/testing (quick login on the Login page).
 * These accounts must exist in the database — see README "Demo accounts".
 * Passwords meet the site rules (uppercase + lowercase + at least 6 chars).
 */
export const DEMO_ACCOUNTS = [
  { role: "buyer", label: "Demo Buyer", email: "buyer@pixelmart.com", password: "Buyer123!" },
  { role: "seller", label: "Demo Seller", email: "seller@pixelmart.com", password: "Seller123!" },
  { role: "admin", label: "Demo Admin", email: "admin@pixelmart.com", password: "Admin123!" },
] as const;
