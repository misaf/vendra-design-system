# Vendra API alignment

Use this guide to configure the Laravel catalog or look up a storefront API requirement. For verified checkout, authentication, and replay behavior, use the [Laravel order contract](ORDER-CONTRACT.md).

## Server catalog mode

Build and start from the repository root:

```sh
npm run build
VF_API_BASE=https://backend.example.test VF_ORIGIN=https://florist.example.test npm start
```

Include any deployment path in `VF_API_BASE` and omit the trailing `/api`. One server deployment uses one configured backend. Laravel resolves the tenant from the storefront `Origin` header. Catalog requests send the route locale as `Accept-Language`.

Home, shop, categories, and products read `GET /api/catalog/products` and `GET /api/catalog/product-categories`. The catalog resolves referenced current prices through `GET /api/catalog/product-prices/{id}` and displays the reported currency. Failed requests offer a retry. The catalog is read-only and bypasses the demo session. Customer ordering requires the [pilot contracts](ORDER-CONTRACT.md). [Live catalog #250](https://github.com/misaf/vendra-design-system/issues/250)

With no backend configured, the server runs the sample flow. The Pages export always uses samples. Run `npm run test:smoke:app` and `npm run test:smoke:catalog` after the server build.

## A. Sample data and adapters (this repo)

The [OpenAPI snapshot](../tests/fixtures/vendra-openapi.json) describes the JSON-LD/Hydra records used by the demo. [Contract tests](../tests/api-contract.test.mjs) validate sample records and checkout requests against it.

| Resource | Sample data and adapter |
| --- | --- |
| Catalog | [Sample catalog](../src/storefront/catalog/sample-catalog.js), [categories](../src/storefront/catalog/product-categories.js), and [product adapter](../src/storefront/catalog/product-api.js). Extra configuration is keyed by product token. |
| Delivery | [Zone rules](../src/storefront/delivery/delivery-zones.js) and [schedule](../src/storefront/delivery/delivery-schedule.js) define sample fees, cutoffs, dates, and slots. |
| Orders and checkout | [Sample account orders](../src/storefront/customer/account-data.js), [order records](../src/storefront/orders/order-records.js), and [checkout request](../src/storefront/checkout/checkout-request.js). |
| FAQ, journal, and policies | [FAQ copy](../src/storefront/content/faq/copy.js), [journal content](../src/storefront/content/journal-content.js), and [policy copy](../src/storefront/content/policy/copy.js). |

- `Product.token` is the customer-facing code. English slugs serve as sample category keys. Product URLs use codes.
- Sample amounts use `IRT` (Toman), with `minorAmount` equal to `amount`. One Toman equals ten Rial (`IRR`).
- Delivery slots use local times such as `08:00`. Line metadata carries `token`, `size`, comma-separated `addons`, and `cardMessage`.
- Sample order statuses include `placed`, `arranging`, `ready`, `out_for_delivery`, `delivered`, and `cancelled`. The sample discount derives from items plus delivery minus the total.
- `Multimedia.responsiveImages` maps widths or format-width pairs such as `webp 960` to URLs. Custom properties carry dimensions, localized alt text, and a blurred placeholder. The adapter can also render a single `url`.
- FAQ copy supports `{fee:<zone>}`, `{cutoff:<zone>}`, and `{freeDeliveryFrom}` from the delivery rules.

## B. Backend requests (vendra)

These request numbers are used in source comments. They originated with the OpenAPI snapshot. See the [pilot audit](PILOT-AUDIT.md#laravel-contract-findings) for evidence and outstanding acceptance checks.

### Cart and checkout

1. **Cart writes.** Issue server carts and support line creation, updates, and removal. Return server prices, totals, and expiry.
2. **Delivery quote result.** The audited response supplies zone, distance, fee, currency, and a manual-quote flag. Bind the reviewed quote to checkout and surface changes before placing an order.
3. **Checkout result.** Authenticated checkout returns the created order. Supply its number and totals and, for online payment, the redirect described in B30. [Checkout decoder](../src/storefront/checkout/laravel/checkout-response.js)
4. **Checkout fields.** Agree on sender and recipient contacts, address details, per-line choices and card messages, promo codes, and balance use. The sample gateway values are `card`, `online`, `cod`, `wallet`, and `whatsapp`. For manual transfer, the sample `paymentReference` combines the last four card digits and transfer reference.

### Delivery

5. **Zone rules.** Expose cutoffs, distance origins, free-delivery thresholds, and restrictions by zone.
6. **Schedule.** Expose the store's IANA timezone, available and sold-out dates, slot lead times, and zone-specific availability.

### Catalogue

7. **Product code.** Look up the exact `token`. The storefront normalizes spaces, lowercase, and Persian digits.
8. **Product data the storefront shows.** Define the catalog fields for occasions, priced sizes, add-ons, same-day eligibility, badges, descriptions, and care.
9. **Images.** Embed media with responsive original, AVIF, and WebP candidates, dimensions, placeholders, and localized alt text.
10. **Product filters.** Support price range, occasion, same-day availability, and price sorting.

### Customers and accounts

11. **Authentication.** Use customer-scoped sessions for private data. Audited carts and orders require authentication. For phone sign-in, format the SMS's last line as `@shop.example #12345` for WebOTP. A new code replaces the previous one. Load personal details from the server per session, keep them out of persistent browser storage, and clear them on sign-out.
12. **Profile.** Provide `GET` and `PATCH /api/customers/me` for name, email, language, and SMS preferences.
13. **Addresses.** Manage addresses accessible by `Checkout.addressId`.
14. **Reminders.** Manage annual occasion reminders.
15. **Balance.** Return current balance and transaction history.

### Orders

16. **Track by order number and mobile.** Authorize a guest lookup using the sender or recipient number. A verified sender can see the full order. A recipient sees delivery status and details without sender details, prices, payment data, or card messages. Rate-limit lookups and use hard-to-guess references. [Demo tracking](../src/storefront/orders/tracking/useTrack.js)
17. **Order detail.** Return status timestamps, delivery details, discounts, balance use, proof of delivery, and cancellation.

### Store settings

18. **Tenant settings.** Provide branding, theme, contact channels, address and pin, weekly opening hours and dated exceptions, currency, ordered payment methods, enabled features, and ordered locales with an explicit default. See [locale configuration](STOREFRONT.md#storefront-locales).

### Marketing

19. **Promo codes.** Validate the code against the cart and return the discount.

### Content

20. **Rich content.** Give posts and pages localized summaries and structured blocks, plus a publication timestamp. Blocks can represent paragraphs, headings, lists, quotes, tips, and images.
21. **Journal extras.** Include related products and an embedded cover image with alt text.
22. **Policy placeholders.** Expose the store settings and delivery rules needed to render current fees, zones, slots, contact details, and hours.

### Inquiries

23. **Phone-only messages.** Allow a nullable email when a phone number is supplied.
24. **Wedding inquiries.** The demo places event details in the message. Structured fields are optional for filtering.
25. **Exchange rates.** A store switching beyond Rial and Toman needs rates, decimal precision, formatting, and an update timestamp.

### Not built yet (no data)

26. **Reviews.** A review resource needs localized text, a rating, moderation, and product-level counts and averages.
27. **Customer uploads.** An authenticated endpoint should validate file type and size and return a media reference.
28. **Earlier prices.** Supply an explicit compare-at amount and optional sale dates. Price history alone cannot identify a promotion.
29. **Trust seals.** Supply the exact panel-issued link and image for each seal.
30. **Online payment.** Checkout returns the order number and a `payment` redirect with `url`, `method`, and `fields`. Laravel verifies the provider callback once and returns the browser to `/<lang>/checkout/?payment=return&order=<number>`. Read payment state by authorized order number. A failed or cancelled payment can request a new redirect for the same order via `POST /api/sales/payments`. Balance top-ups also need a server-confirmed result. The demo bank is simulated.
31. **Analytics.** A consented collector at `VF_STORE.analyticsUrl` accepts event batches via `sendBeacon`. Include documented event parameters and currency. Keep names, phones, addresses, and card messages out of events. [Analytics client](../src/platform/browser/integrations/analytics.js)
32. **Featured products.** Provide a ready-made flag and sort order or a tenant list of product references.
33. **Category photos.** Embed square responsive images with alt text.
34. **Display photos.** Add a 2400px candidate for large counter screens.
35. **Stock refresh.** The browser polls product stock every two minutes when configured with an API. A lightweight conditional request would reduce repeated catalog reads.
36. **Counter handover.** The demo transfers product selections via `bag/?lines=…`. A server-issued cart token could replace the encoded lines.

### Repeated requests

37. **Idempotency keys.** Checkout and inquiries send a UUID `Idempotency-Key`. The [browser helper](../src/platform/browser/integrations/idempotency.js) reuses the key for the same request fingerprint and scope while the attempt is unsettled. It persists the fingerprint and key when storage is available. The [checkout retry work](https://github.com/misaf/vendra-design-system/issues/435) owns persisting the original payload across reloads. Reads time out after 10 seconds and writes after 20 seconds.

   The backend needs a scoped, atomic replay record that returns the original result, distinguishes in-flight retries and changed payloads, and permits the header in CORS. Confirm retention and conflict responses with the backend owners. [Observed replay failure](ORDER-CONTRACT.md#lost-response-checkout-replay)

### Channels

38. **Attribution.** Consented `page_view` and `purchase` events include UTM fields and the referrer host. Reporting can join `purchase.transaction_id` to the order. Storing attribution directly on the order needs a separate checkout contract.
