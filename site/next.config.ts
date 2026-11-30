import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const dev = process.env.NODE_ENV !== "production";

/**
 * Content Security Policy: only what the site really loads. Scripts and styles from the site itself
 * (Next.js adds small inline scripts, hence 'unsafe-inline'); images and video from the site or https
 * (uploaded files may come from the R2 bucket by signed link); embedded players only from the
 * privacy-enhanced YouTube and Vimeo hosts; nothing may frame the site.
 */
// admin uploads go straight from the browser to the private R2 bucket (big videos cannot pass through Workers)
const r2Origin = process.env.R2_ENDPOINT ? new URL(process.env.R2_ENDPOINT).origin : "https://*.r2.cloudflarestorage.com";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${r2Origin}${dev ? " ws: http://localhost:*" : ""}`,
  "frame-src https://www.youtube-nocookie.com https://player.vimeo.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // browsers only honour this over https, so it is harmless on localhost
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // the free host builds with very little memory, so it skips the type check; the code is checked before every commit
  typescript: { ignoreBuildErrors: process.env.SKIP_BUILD_TYPECHECK === "1" },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);

// lets `next dev` read the Cloudflare settings and secrets (wrangler.jsonc, .dev.vars) the way the live site does
if (process.env.NODE_ENV === "development" && process.env.PEAK_CF_DEV === "1") {
  import("@opennextjs/cloudflare").then((m) => m.initOpenNextCloudflareForDev());
}
