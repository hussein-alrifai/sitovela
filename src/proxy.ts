import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale } from "./i18n/routing";
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/" + defaultLocale;
  return NextResponse.redirect(url);
}
export const config = { matcher: ["/"] };
