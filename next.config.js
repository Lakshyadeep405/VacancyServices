// @ts-check
// Only import Sentry wrapper when DSN is configured — prevents build hangs in local dev
const hasSentry = !!process.env.NEXT_PUBLIC_SENTRY_DSN;
const { withSentryConfig } = hasSentry ? require("@sentry/nextjs") : { withSentryConfig: (c) => c };

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // instrumentationHook is only needed for Sentry's server/edge initialization.
  // Enabling it without Sentry causes a build hang in Next.js 14.
  ...(hasSentry && {
    experimental: {
      instrumentationHook: true,
    },
  }),

  async redirects() {
    return [
      {
        source: "/terms-and-conditions",
        destination: "/terms",
        permanent: true,
      },
      {
        source: "/cancellation-policy",
        destination: "/refund-policy",
        permanent: true,
      },
      {
        source: "/cancellation-and-refund-policy",
        destination: "/refund-policy",
        permanent: true,
      },
      {
        source: "/pricing",
        destination: "/jobs",
        permanent: true,
      },
    ];
  },

  /**
   * Security headers applied to every response.
   * https://nextjs.org/docs/advanced-features/security-headers
   */
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // Prevent clickjacking
          { key: "X-Frame-Options", value: "DENY" },
          // Prevent MIME-type sniffing
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Control referrer information
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Disable sensors/permissions not needed by this app
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(self)",
          },
          // Content Security Policy
          // Adjust 'connect-src' when you add new API integrations.
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              // Scripts: self + inline scripts needed by Next.js hydration + Sentry CDN
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://browser.sentry-cdn.com https://js.sentry-cdn.com",
              // Styles: self + inline (Tailwind injects inline styles)
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              // Fonts
              "font-src 'self' https://fonts.gstatic.com",
              // Images: self + data URIs (for inline SVGs) + Supabase storage
              "img-src 'self' data: blob: https://*.supabase.co https://*.supabase.in",
              // API connections: Supabase + Sentry + PayU + our own API routes
              "connect-src 'self' https://*.supabase.co https://*.supabase.in https://o*.ingest.sentry.io https://secure.payu.in https://test.payu.in wss://*.supabase.co",
              // Forms: only submit to self and PayU
              "form-action 'self' https://secure.payu.in https://test.payu.in",
              // Allow embedding own generated PDFs in preview frames
              "frame-src 'self'",
              // Frames: deny external embedding
              "frame-ancestors 'none'",
              // Prevent mixed content
              "upgrade-insecure-requests",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

// Only wrap with Sentry when DSN is configured (set in production env vars)
// In local dev without NEXT_PUBLIC_SENTRY_DSN set, exports nextConfig directly
module.exports = hasSentry
  ? withSentryConfig(nextConfig, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      silent: true,
      disableSourceMapUpload: !process.env.CI,
      autoInstrumentServerFunctions: true,
      autoInstrumentMiddleware: true,
      autoInstrumentAppDirectory: true,
      hideSourceMaps: true,
      tunnelRoute: undefined,
    })
  : nextConfig;

