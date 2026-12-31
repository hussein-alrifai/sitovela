import { describe, expect, it } from "vitest";
import { brand, resolveBrandName } from "../src/config/brand";
import { plans, divisions, templates, formatEuro } from "../src/config/catalog";
import { roadmap } from "../src/config/roadmap";
import { defaultLocale, isLocale, locales } from "../src/i18n/routing";
import en from "../src/messages/en.json";
import itMessages from "../src/messages/it.json";
function keys(value: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(value).flatMap(([k, v]) => typeof v === "object" && v !== null
    ? keys(v as Record<string, unknown>, prefix + k + ".") : [prefix + k]).sort();
}
describe("approved plan", () => {
  it("keeps all prices in integer cents and annual pricing at ten months", () => {
    expect(plans.map(p => p.monthlyCents)).toEqual([1900,3900,6900]);
    expect(plans.map(p => p.managedSetupCents)).toEqual([14900,29900,49900]);
    for (const p of plans) expect(p.annualCents).toBe(p.monthlyCents * 10);
  });
  it("preserves launch scope", () => {
    expect(divisions).toHaveLength(6);
    expect(templates).toHaveLength(8);
    expect(roadmap).toHaveLength(101);
    expect(roadmap[99].version).toBe("1.00");
    expect(roadmap[100].version).toBe("1.01");
    expect(roadmap.filter(x => x.status === "included")).toHaveLength(101);
    expect(brand.commercialLaunch).toBe(false);
  });
  it("formats euro prices", () => {
    expect(formatEuro(3900,"en")).toContain("39");
    expect(formatEuro(3900,"it")).toContain("€");
  });
});
describe("routing and messages", () => {
  it("uses Italian by default and rejects unknown locale values", () => {
    expect(defaultLocale).toBe("it");
    expect(locales.every(isLocale)).toBe(true);
    expect(isLocale("fr")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
  it("maintains translation parity", () => {
    expect(keys(en)).toEqual(keys(itMessages));
  });
});
describe("configurable brand", () => {
  it("defaults and permits a new brand", () => {
    expect(resolveBrandName()).toBe("SitoConTe");
    expect(resolveBrandName("SitoVela")).toBe("SitoConTe");
    expect(resolveBrandName("  New brand  ")).toBe("New brand");
  });
  it("rejects unsafe and overlong brand names", () => {
    expect(() => resolveBrandName("<script>")).toThrow();
    expect(() => resolveBrandName("x".repeat(41))).toThrow();
  });
});
