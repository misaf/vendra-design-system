# Florist storefront

See the [shared provider contracts and parity matrix](PROVIDER-CONTRACTS.md) for permanent storefront architecture, capability, compatibility and verification rules.

Start here to run the app, find a feature, or choose a test. For a live tenant, see the [API setup](API.md#server-catalog-mode) and [pilot launch checklist](PILOT-AUDIT.md#implementation-and-release-gates).

## Commands

From the repository root with Node.js 22.22.2 or newer:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000/`. To try the component fixtures and gallery, run `npm run dev:gallery` and open `/guidelines/ui-gallery.html`.

| Task | Command |
| --- | --- |
| Regenerate tokens, themes, and assets | `npm run generate` |
| Check docs, generated files, formatting, and lint | `npm run check` |
| Check types, import boundaries, and unit tests | `npm test` |
| Run all Playwright suites | `npm run test:e2e` |
| Build the Node-hosted storefront | `npm run build` then `npm start` |
| Build and preview the static demo | `npm run build:demo` then `npm run preview:demo` |

## Editing a page

Localized App Router pages in [`src/app/[locale]/`](../src/app/%5Blocale%5D/) handle route inputs and compose a screen. Keep the screen, hooks, copy, styles, and tests with the feature.

| Change | Feature directory under `src/storefront/` |
| --- | --- |
| Home, shop, product, search | `catalog/` |
| Bag and editable lines | `cart/` |
| Delivery rules, zones, and slot picker | `delivery/` |
| Totals and discounts | `pricing/` |
| Checkout, payments, and retry | `checkout/` |
| Sign-in, account, and saved products | `customer/` |
| Accepted orders and tracking | `orders/` |
| Journal, policies, FAQ, contact, and weddings | `content/` |
| Counter display | `presentation/` |
| Header, footer, and navigation | `shell/` |
| Browser session across routes | `session/` |

Keep route composition outside `components/`. For example, `checkout/order-checkout/CheckoutView.jsx` composes the shell, checkout controls, and the pricing-owned order summary. `useCheckout.js` supplies their values and actions. Put shared controls with their owner, even when another route uses them. See [UI ownership](UI.md).

### Storefront locales

English and Persian are enabled by default. Keep their copy keys and list shapes aligned. The ordered `languages` list controls availability and `defaultLanguage` selects the fallback. Translations try the exact tag, its base language, then the configured fallback. Arabic has right-to-left layout, Arabic digits, and a Gregorian calendar.

To exercise another locale in the static demo:

```sh
NEXT_PUBLIC_VF_STOREFRONT_LOCALES=en,fa,ar NEXT_PUBLIC_VF_STOREFRONT_DEFAULT_LOCALE=fa \
  npm run test:e2e:demo -- configured-locales.spec.mjs --project=desktop --project=mobile
```

The server can read tenant locale settings per request from `VF_TENANT_LOCALE_SETTINGS`. For example, `{"default":{"languages":["en","fa","ar"],"defaultLanguage":"fa"}}` enables Arabic for the default deployment. Static exports use the build-time settings. Runtime requests for a previously supported, now-disabled locale redirect to the enabled default with the existing resource path and applicable localized category/Journal slug. Unsupported locale segments remain unavailable.

### Page state and lifecycle

React owns screen state and effects. The browser session and presentation controllers expose per-instance snapshots with `useSyncExternalStore`. Session actions can read the latest snapshot between commits.

The shared document mounts the demo session above locale routes, so drafts survive route and language changes. The prerendered demo root stays inert until session restore completes. Live browsing uses the same document with a navigation-only session. The router owns the locale, search query, category, stock filter, and paging. The deployment owns the tenant, theme, and API settings. The [page lifecycle hook](../src/storefront/shell/page-lifecycle.js) updates metadata, focus, and announcements after commit and cleans up on navigation. Features report their own view and list analytics.

Use [`store.cart`](../src/storefront/cart/cart-session.js) for selected lines and changes and [`store.delivery`](../src/storefront/delivery/delivery-draft.js) for the active customer's draft. Session updates can invalidate checkout state atomically. The header receives the computed bag count. Verify cross-route changes with the [customer state suite](../e2e/customer/customer-state-integrity.spec.mjs).

### Import boundaries

- Presentational files in capability `components/` directories receive business values and callbacks through props. They can import React, reusable design-system controls outside the gallery, shell UI helpers, and other presentational files. The shell's `Shell.jsx` coordinator sits outside that presentational rule.
- Keep shared HTTP machinery under `src/platform/` and feature Laravel adapters under `src/storefront/<feature>/laravel/`. Browser and client modules cannot reach server-only modules.
- Dependencies point from the route to the feature. Storefront code cannot import App Router pages,
  layouts or route helpers. Keep business behavior in the feature so the app and previews can both use it.
- Routes select the demo implementation when needed. Storefront features cannot import `src/demo/` at runtime.

The [import checker](../tools/app-dependencies.mjs) follows static re-exports and literal dynamic imports and checks for missing imports and cycles. Run `node --test tests/app-dependencies.test.mjs` to verify its rules.

## Production integration

`npm run build` creates the Next.js server. Set `VF_API_BASE` and `VF_ORIGIN` when starting it to use Laravel data in the shared home, shop, search, and product screens. The [live catalog adapter](../src/storefront/catalog/laravel/storefront-catalog.ts) gives those screens localized categories, products, prices, and stock. It serves eligible Laravel Media Library images through the storefront’s own domain and falls back to the shared image placeholders when needed. Missing product records return 404, missing prices are marked unavailable, and catalog request failures offer a retry.

Set `VF_JOURNAL_ENABLED=1` on live deployments whose Laravel tenant serves the blog-post collection. This enables journal navigation and both localized routes while the storefront's journal feature is enabled. The list shows published tenant articles or an empty state. Missing articles return 404, and failed reads offer a retry. See the [journal API contract](API.md#content).

Set `VF_NEWSLETTER_ENABLED=1` on live deployments whose Laravel tenant serves the newsletter subscriptions endpoint. The home form uses `VF_API_BASE` and `VF_ORIGIN` to submit to that tenant. The same-origin storefront route keeps the backend URL on the server. See the [newsletter API contract](API.md#marketing).

Live browsing supports category navigation, search by name or product code, and filtering to products confirmed in stock. With the shared customer session configured, set `VF_ORDERING_ENABLED=1` for the live bag and bank-transfer checkout, and `VF_ORDER_HISTORY_ENABLED=1` for signed-in order history and tracking. See the [live offline checkout contract](ORDER-CONTRACT.md#live-offline-checkout) for Laravel setup, delivery quotes, and order recovery.

### Tracing feature changes

| Change | Owner and verification |
| --- | --- |
| Laravel product payload | The [localized product route](../src/app/%5Blocale%5D/product/%5Bcode%5D/page.tsx) loads the product and composes the shared [product screen](../src/storefront/catalog/product/ProductScreen.jsx). Follow the [catalog lookup](../src/storefront/catalog/laravel/catalog.mjs), [resource decoding](../src/storefront/catalog/laravel/product-resource.mjs), and [localized product mapping](../src/storefront/catalog/laravel/product-details.ts). [Catalog contract tests](../src/storefront/catalog/laravel/catalog.test.mjs) cover pagination, price lookup, upstream errors, and tenant isolation. [Live lookup smoke tests](../e2e/smoke/product-lookup.spec.mjs) exercise the production route with the Laravel fixture. [Export smoke tests](../e2e/smoke/export.spec.mjs) exercise the static demo in both languages. |
| Live bag edits | Cart owns the [quantity and removal controls](../src/storefront/cart/bag/LiveBagItems.jsx) and the [bag adapter](../src/storefront/cart/laravel/live-bag.ts) used by Add to Bag, quantity edits, and checkout bag reads. The controls refresh the header count after each write and pass Laravel’s updated bag to the screen for totals and the empty state. [Bag update tests](../src/storefront/cart/laravel/update-live-bag.test.mjs) cover quantity changes, removal of the final item, and rejected updates. |
| Delivery cutoff | Delivery owns [day and slot rules](../src/storefront/delivery/delivery-window.js), [localized picker options](../src/storefront/delivery/delivery-options.js), and [selection validation](../src/storefront/delivery/delivery-validation.js). The [bag hook](../src/storefront/cart/bag/useBag.js) passes the options to the picker and applies customer selections to the draft. The [colocated cutoff tests](../src/storefront/delivery/delivery-window.test.mjs) and [bag delivery flow](../e2e/cart/bag-delivery.spec.mjs) cover availability, cutoff messages, and expired selections. |
| Live delivery pin | Delivery owns the [map and coordinate fields](../src/storefront/delivery/ui/DeliveryPin.jsx) and [localized coordinate parsing](../src/storefront/delivery/location.js). The [checkout screen](../src/storefront/checkout/order-checkout/LiveOrdering.jsx) submits the validated point with the recipient and transfer reference for Laravel to quote. [Location tests](../src/storefront/delivery/location.test.mjs) cover Latin and Persian input, empty fields, and invalid coordinates. |
| Lost checkout response | Live bank-transfer checkout owns [durable attempts](../src/storefront/checkout/order-checkout/checkout-attempt.js) and [placement and recovery](../src/storefront/checkout/order-checkout/place-order.ts). The [live offline replay test](../src/storefront/checkout/order-checkout/checkout-attempt.test.mjs) drops the response after a simulated commit and verifies that the retry after reload sends the same payload and key and returns the original order. The [order contract](ORDER-CONTRACT.md#lost-response-checkout-replay) records verified Laravel replay. The [demo timeout flow](../e2e/checkout/checkout-timeout.spec.mjs) covers the demo client, and [#441](https://github.com/misaf/vendra-design-system/issues/441) tracks the payment-return handoff from checkout to orders. |

The demo product screen and standalone `?page=product` preview share the same screen and [pricing rules](../src/storefront/catalog/product/quote.js). The router owns size, add-ons, and quantity in the product URL. Contact and weddings share the [inquiry adapter](../src/storefront/content/laravel/inquiries.js). The home page uses the [newsletter adapter](../src/storefront/catalog/laravel/newsletter.js). Both share the browser API for transport and demo mode.

## Runtime and export

- [`src/app/_document/`](../src/app/_document/) mounts the session for the selected data source and renders page metadata. [`src/app/_routing/`](../src/app/_routing/) resolves initial route state. [`catalog-mode.ts`](../src/platform/server/catalog-mode.ts) reads the deployment API settings at request time.
- [StorefrontSession.tsx](../src/app/_document/StorefrontSession.tsx) uses Next.js navigation for path changes and browser history for query-only updates. Runtime order tracking links use full-page navigation. `SearchState` feeds the current address into the session.
- The demo document provides the API client and analytics tracker to features through React context. Browser fixtures may configure the same client through `window.__vfRuntime.api`. Analytics events and attribution are recorded only with consent.
- Turbopack bundles styles and fonts and loads Leaflet on demand. The gallery prepares its standalone fixture styles separately. Asset preparation writes tenant stylesheets to `public/`. Edit the source and regenerate `.generated/` instead of editing the output.

## Next.js development and static export

Both builds share `.next/`. Run the server smoke tests before building the export, or rebuild the server before starting it again.

```sh
npm run build
npm run test:smoke:app
npm run test:smoke:catalog

# Use matching public settings for a Pages build and its smoke tests.
(
  export VF_BASE_PATH=/vendra-design-system VF_ORIGIN=https://misaf.github.io
  npm run build:demo && npm run test:smoke:demo
)
```

The app smoke suite uses sample mode. The catalog smoke suite checks the shared screens in English and Persian, localized category links, upstream failures, and the checkout capability gate. Its Laravel-shaped fixture checks origin and locale headers and records any attempted writes. The demo suite checks the exported artifact. Smoke reports are written under `e2e/test-results/next/`.

### GitHub Pages demo

[CI](../.github/workflows/ci.yml) uploads `.generated/export/` on successful `master` runs. Set the Pages source to **GitHub Actions**. The build uses the repository path as `VF_BASE_PATH`. Open the [demo presentation](https://misaf.github.io/vendra-design-system/en/presentation/) to verify a direct link.

[Export routes](../tools/build/routes.mjs) generate HTML, metadata, structured data, sitemap, and robots files. The fallback `404.html` lets the browser restore runtime tracking URLs and handle legacy product and journal addresses. Hydration uses the build clock for the initial HTML, then updates delivery availability to the current time. The export ships compressed assets and a service worker for offline presentation.

## Browser tests

```sh
npm exec -- playwright install chromium
npm run test:e2e
```

Use `test:e2e:demo` for production storefront flows, accessibility, visuals, devices, and performance, or `test:e2e:dev` for source fixtures and components. The combined command routes `--project` filters to the right suite, such as `--project=components` for development or `--project=tv` for the export.

- Capability specs live under `e2e/<feature>/`. Cross-page and device specs live in [`e2e/storefront/`](../e2e/storefront/) and [`e2e/devices/`](../e2e/devices/). Reports are under `e2e/playwright-report/` and baselines under `e2e/__screenshots__/`.
- `openSite()` waits for prerendered content to become interactive. Wait on the specific controls your test uses. Screenshot cases use `settlePage()` for fonts, images, and stable layout. Performance cases wait for the resources they measure.
- Keep macOS and Linux baselines separate. Use `npm run test:e2e:update` locally and the **Update screenshots** workflow on a non-default branch for Linux. Review the visual changes in the PR before merging.
- The [performance suite](../e2e/storefront/performance.spec.mjs) checks initial compressed assets, layout shift, and rendering under throttling. Adjust budgets only for deliberate changes.

### Continuous integration

CI runs on pull requests, pushes to `master`, and manual dispatch. Changes limited to `.github/` skip browser tests on automatic runs. Dispatch CI manually when a workflow change needs browser coverage.

The check job installs dependencies and runs `npm run check` and `npm test`. Four dev browser jobs cover desktop/mobile fixtures, design-system components, and two storefront-component shards. The production job runs the server and export suites. Browser jobs use the pinned Playwright image and have a 75-minute limit. When upgrading Playwright, update both workflow image tags to match `@playwright/test`.

### Component tests

Place `<Name>.fixture.jsx` and `<Name>.spec.mjs` beside the component. Render controlled props and report callbacks through plain `<output>` elements. Use [the shared helpers](../e2e/component-test.mjs) to open the fixture and test behavior plus accessibility in English and Persian.

```sh
npm run test:e2e:dev -- --project=components
npm run test:e2e:dev -- --project=storefront-components
```

Require a fixture/spec pair for reusable components and remove newly covered storefront components from [the coverage exceptions](../tests/storefront-components-without-specs.json).

## Styling rules

- **Tailwind 4.3.5, local build, `tw:` prefix.** Use named spacing, layout, and semantic colors. Write full utility names and prefer logical sides such as `ps-` and `pe-`. Preflight is off. Reusable migrated components use `tw:component:` defaults and call sites use ordinary `tw:` utilities. See [the pilot conventions](UI.md#section-b--button-and-iconbutton-pilot).
- Put component styles beside their owner and shared route styles under [`src/app/_styles/`](../src/app/_styles/). Keep custom CSS for contextual selectors and component internals.
- Use media breakpoints at 768px, 1024px, and 1440px. Use container queries for finer layout and CSS for phone, tablet, and desktop variants. Give each mobile view one primary action above the tab bar.
- For compact or TV layouts, use `data-density` and match the provider density for overlays. Check English and Persian on phone, tablet, and desktop.

## Demo behavior

- Products use searchable codes such as `VF-7K2M4Q`. Shop filters and pagination persist in the URL. `VF_STORE.shopPageSize` defaults to 12 and should be a multiple of 12 for complete grid rows.
- Checkout stores demo orders in session storage. Tracking and **Order again** use those records. Sign-out clears demo account data, signed-in payment recovery records, and private saved-item state. Live identity, balances, and payments need backend data.
- Store preferences, payments, features, contact channels, and map tiles are configured in [`store-config.js`](../src/storefront/store/store-config.js). Regenerate assets after changes. Use live tenant settings and florist-approved policies for launch.
- Preview a page with `/en/?page=checkout`, a theme with `?tenant=clay`, or a recoverable shop error with `/fa/shop/?demo=error`. Fill the delivery form before testing the checkout's simulated payment error.

## TV mode

Open a storefront page with `?tv=1` or `?tv=0` to save a device preference. Otherwise the app uses the saved choice or TV detection. TV density makes type, focus, and controls larger. Arrow keys move physical focus, while widgets such as sliders, menus, and text inputs keep their own keys. The `tv` Playwright project covers English and Persian at 1920 × 1080.

## Shop display setup

Open `/en/presentation/` directly. Tap or use **OK**, open **Seller tools**, then choose **Set up this display**. Pick a collection, layout, captions, and manual tablet browsing or automatic TV play. Save up to 20 named collections. A transferred JSON setup or setup link carries display preferences and preserves the receiving device's PIN. Customer orders and shortlists stay on their original device.

Playback pauses while seller dialogs are open or the tab is hidden. Wait for **Ready offline** before disconnecting. The service worker caches the display shell and selected photos. A failed next photo keeps the last good product. Seller tools report offline status, stock refresh failures, and photo failures. Use printed product QR codes where the browser supports scanning. Share a configured product by link, a shortlist through `saved/?ids=…`, or an order through `bag/?lines=…`.

```sh
npm run test:e2e:demo -- devices.spec.mjs --project=touch-phone --project=tablet --project=tv
```

Verify physical devices during rollout, especially Safari on iPad and TV browsers. See the [sample photography](../public/assets/products/README.md) for how the demo imagery was made.
