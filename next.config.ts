import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");
const config: NextConfig = {
  poweredByHeader: false,
  experimental: { globalNotFound: true },
  reactStrictMode: true,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }
      ]
    },...["/api/:path*","/:locale/account/:path*","/:locale/admin/:path*","/api/auth","/api/workspace","/api/mfa","/api/admin","/api/builder","/api/site-media/:path*","/:locale/workspace","/:locale/workspace/:path*","/:locale/admin","/:locale/login","/:locale/register","/:locale/verify-email","/:locale/forgot-password","/:locale/reset-password","/:locale/account"].map(source=>({source,headers:[
      {key:"Cache-Control",value:"private, no-store"},
      {key:"Referrer-Policy",value:"no-referrer"}
    ]}))];
  }
};
export default withNextIntl(config);
