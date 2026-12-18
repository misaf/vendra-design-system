// Globals the shared storefront logic reads but does not declare itself.
// Type-checked with `npm run typecheck`; nothing here ships to the browser.
// tools/app-dependencies.mjs fails any window.VF_* or window.AG_* access.

interface Window {
  // Browser integrations exposed by the Next.js client entry for tests and QA.
  __vfRuntime?: {
    track: import('./integrations/analytics.js').VfTracker | null;
    payment: typeof import('../../storefront/checkout/payments.js').vfPayment;
    api: import('./integrations/api.js').VfApi | null;
  };
  __vfDevStore?: typeof import('../../storefront/store/store-config.js').VF_STORE;
  // The storefront session bridge exposed to browser fixtures.
  __vfSite?: object;
  // The standalone map fixtures use Leaflet's browser global.
  L: typeof import('leaflet');
}

// Turbopack loads styles imported by browser modules.
declare module '*.css' {}
