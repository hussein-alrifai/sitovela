import "server-only";
import { z } from "zod";
const appEnvSchema = z.enum(["development", "preview", "production"]);
/** Deployment environment is operational context; no commercial release switch exists in V0.01. */
export const environment = Object.freeze({
  mode: appEnvSchema.parse(process.env.APP_ENV ?? (
    process.env.VERCEL_ENV === "preview" ? "preview" :
    process.env.NODE_ENV === "production" ? "production" : "development"
  ))
});
