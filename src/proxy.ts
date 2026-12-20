import { NextResponse, type NextRequest } from "next/server";
import { languageCookie,preferredLocale } from "./i18n/preference";
import { isPublicPath,localizedPath,localeFromPath } from "./i18n/paths";
export function proxy(request: NextRequest) {
  const path=request.nextUrl.pathname;
  if(!isPublicPath(path)){
    // A nested path with an unsupported locale can bypass the global fallback
    // under locale-specific root layouts. Route it internally to the same neutral 404.
    // The address bar and real HTTP status are preserved; never rewrite recognized locale paths.
    if(!localeFromPath(path)&&path.split("/").filter(Boolean).length>1){
      const missing=request.nextUrl.clone();
      missing.pathname="/__missing";
      return NextResponse.rewrite(missing);
    }
    return NextResponse.next();
  }
  const locale=preferredLocale(request.cookies.get(languageCookie)?.value);
  const url=request.nextUrl.clone();
  url.pathname=localizedPath(locale,path);
  // Preserve query and avoid shared-cache reuse of a cookie-dependent redirect.
  const response=NextResponse.redirect(url,307);
  response.headers.set("Cache-Control","private, no-store");
  response.headers.set("Vary","Cookie");
  return response;
}
export const config = { matcher: ["/((?!api(?:/|$)|_next(?:/|$)|.*\\..*).*)"] };
