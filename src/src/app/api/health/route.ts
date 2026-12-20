import { brand } from "@/config/brand";
import { environment } from "@/config/env";
export function GET() {
  return Response.json({status: "ok", version: brand.version, stage: environment.mode, commercialLaunch: false}, {
    headers: {"Cache-Control": "no-store"}
  });
}
