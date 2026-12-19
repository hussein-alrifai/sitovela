import { defineRouting } from "next-intl/routing";
export const locales = ["it", "en"] as const;
export type Locale = typeof locales[number];
export const defaultLocale: Locale = "it";
export const routing = defineRouting({
  locales, defaultLocale, localePrefix: "always", localeDetection: false, localeCookie: false
});
export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}
