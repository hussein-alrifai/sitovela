import { z } from "zod";

export const brandNameSchema = z.string().trim().min(1).max(40).refine(
  (value) => !/[<>\u0000-\u001F]/.test(value), "Brand name contains invalid characters"
);

export function resolveBrandName(value?: string) {
  return brandNameSchema.parse(value === undefined || value.trim() === "" || value.trim() === "SitoVela" ? "SitoConTe" : value);
}

export const brand = Object.freeze({
  name: resolveBrandName(process.env.NEXT_PUBLIC_BRAND_NAME),
  founder: "Hussein AlRifai",
  market: "IT",
  version: "1.02",
  releaseDate: "2026-12-31",
  commercialLaunch: false
} as const);
