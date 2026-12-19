export const plans = [
  { id: "essential", monthlyCents: 1900, annualCents: 19000, managedSetupCents: 14900, pages: 5, siteLanguages: 1, storageMb: 500, teamMembers: 1, booking: false, commerce: false, productLimit: 0 },
  { id: "professional", monthlyCents: 3900, annualCents: 39000, managedSetupCents: 29900, pages: 15, siteLanguages: 2, storageMb: 2000, teamMembers: 3, booking: true, commerce: false, productLimit: 0 },
  { id: "business", monthlyCents: 6900, annualCents: 69000, managedSetupCents: 49900, pages: 30, siteLanguages: 5, storageMb: 5000, teamMembers: 5, booking: true, commerce: true, productLimit: 100 }
] as const;
export type PlanId = typeof plans[number]["id"];
export const divisions = ["websites", "booking", "commerce", "growth", "care", "studio"] as const;
export const templates = ["studio", "tavola", "frame", "forma", "atelier", "terra", "forge", "pulse"] as const;
/** Display-only planning catalog. Billing and entitlements require server-side enforcement in later releases. */
export function formatEuro(cents: number, locale: "it" | "en") {
  return new Intl.NumberFormat(locale === "it" ? "it-IT" : "en-IE", {
    style: "currency", currency: "EUR", maximumFractionDigits: 2, minimumFractionDigits: 0
  }).format(cents / 100);
}
