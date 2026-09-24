// sentry.client.config.ts
// Runs in the browser — initializes Sentry for client-side error capturing.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    tracesSampleRate: 0.1,
    enabled: process.env.NODE_ENV === "production",
    environment: process.env.NODE_ENV,
    ignoreErrors: [
      "ResizeObserver loop limit exceeded",
      "Non-Error exception captured",
      "Network request failed",
      /^AbortError/,
      /Loading chunk \d+ failed/,
    ],
  });
}
