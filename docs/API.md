# Vendra API alignment

Use this guide to configure the Laravel catalog or look up a storefront API requirement. For verified checkout, authentication, and replay behavior, use the [Laravel order contract](ORDER-CONTRACT.md).

## Server catalog mode

Build and start from the repository root:

```sh
npm run build
VF_API_BASE=https://backend.example.test VF_ORIGIN=https://florist.example.test npm start
```

Include any deployment path in `VF_API_BASE` and omit the trailing `/api`. One server deployment uses one configured backend. Laravel resolves the tenant from the configured storefront `Origin` header. Set `VF_ORIGIN` to the tenant’s public storefront URL. A missing or invalid origin prevents live catalog requests. Catalog requests send the route locale as `Accept-Language`.

The shared home, shop, search, and product screens use live catalog data from `GET /api/catalog/products` and `GET /api/catalog/product-categories`. Shop and search request one Laravel product page at a time with effective prices and media included. Product detail resolves the referenced `effectiveProductPrice` through `GET /api/catalog/product-prices/{id}`. The storefront displays the reported currency. Failed requests offer a retry. Live mode enables browsing, search, stock filtering, position/newest and effective-price ordering, price-range filtering and server-side pagination through the same shared catalog controls. Product detail uses validated public inventory and the current catalog price for an estimated selection total. Enabled offline purchase controls verify the actual returned bag line and server currency/amount before confirming an addition. Server-priced product options and care/delivery capabilities are tracked in [Vendra #291](https://github.com/misaf/vendra/issues/291). Unsupported occasion and delivery/readiness filters are tracked in [Vendra #290](https://github.com/misaf/vendra/issues/290). Sign-in and saved items have separate live configuration. Live bag and offline checkout require the ordering flag and the current Laravel storefront ordering API. Payment return flows remain gated. Customer ordering requires the [pilot contracts](ORDER-CONTRACT.md). [Live catalog #250](https://github.com/misaf/vendra-design-system/issues/250)

For live Shop, the existing `min` and `max` URL values are inclusive nonnegative
integer minor amounts in the default store currency. The provider sends them as
`minPriceMinor` and `maxPriceMinor` to Laravel. `sort=low` and `sort=high` send
`sort[price]=asc` and `sort[price]=desc` exclusively. Laravel handles missing
prices and ties before pagination. The slider upper bound and currency come
from a separate tenant-scoped descending price query (`page=1`, one item),
without the current page or filters. If this price is unavailable or zero-only,
no arbitrary slider bound is offered. A reset removes both range parameters.
The current backend includes `effectiveProductPrice`, which uses the same
newest non-deleted price in the store currency as checkout. A missing effective
price remains unavailable even if a historical or other-currency relationship exists.
Demo retains its existing Toman-based URL semantics and merchandising controls.

### Public Media Library images

The live storefront uses its own `/api/storefront-media/` URLs for Journal covers, attached article
images, catalog photos, and their supported variants. The media route rechecks the article, product,
or category and its public media relationships using the configured Laravel tenant before streaming
the file. The storefront server needs access to Laravel's public `/storage/` path through
`VF_API_BASE`. A Laravel or Admin origin in a Media Library URL stays on the server.

The route serves AVIF, GIF, JPEG, PNG, and WebP files up to 20 MiB. A failed responsive variant
falls back to its original image, then to the bundled placeholder if the original is unavailable.
Inline Journal images must match a public attachment on that article. Live FAQ answers display text and validated HTTP(S) or rooted links from Laravel descriptions. Journal paragraph, heading and quote links use the same validated representation.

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

These requirement numbers are used in source comments. They originated with the OpenAPI snapshot. See the [pilot audit](PILOT-AUDIT.md#laravel-contract-findings) for earlier findings and staging acceptance checks.

### Cart and checkout

1. **Cart writes.** The live bag uses the private Laravel storefront bag API. It lazily creates a customer-owned cart and supports setting or removing a catalog product quantity. The regular cart API and counter handoff paths serve their own carts.
2. **Delivery quote result.** Live offline checkout binds the pin, cart quantities, current prices, currency, and delivery fee to an expiring Laravel review. Checkout resolves the current terms again before taking stock or writing the order.
3. **Checkout result.** Authenticated checkout returns the created order. Online gateways also need the redirect described in [B30](#online-payment-and-wallet-top-ups). [Checkout decoder](../src/storefront/checkout/laravel/checkout-response.js)
4. **Checkout fields.** Agree on sender and recipient contacts, address details, per-line choices and card messages, promo codes, and balance use. The sample gateway values are `card`, `online`, `cod`, `wallet`, and `whatsapp`. For manual transfer, the sample `paymentReference` combines the last four card digits and transfer reference.

### Delivery

5. **Zone rules.** Expose cutoffs, distance origins, free-delivery thresholds, and restrictions by zone.
6. **Schedule.** Expose the store's IANA timezone, available and sold-out dates, slot lead times, and zone-specific availability.

### Catalogue

7. **Product code.** Look up the exact `token`. The storefront normalizes spaces, lowercase, and Persian digits.
8. **Product data the storefront shows.** Define the catalog fields for occasions, priced sizes, add-ons, same-day eligibility, badges, descriptions, and care.
9. **Images.** Embed media with responsive original, AVIF, and WebP candidates, dimensions, placeholders, and localized alt text.
10. **Product filters.** Occasion and same-day eligibility still need authoritative domain contracts. Price range and ordering use the effective-price API described above.

### Customers and accounts

11. **Authentication.** The live boundary is a same-origin Next.js backend for frontend. The browser holds an opaque host-only, Secure, HttpOnly cookie. The Next.js server uses a tenant-bound Laravel Sanctum credential over TLS. The browser session has to survive storefront replacement and be usable by every instance serving that storefront. Laravel owns credential validation and revocation. See the [shared session contract](https://github.com/misaf/vendra/pull/270).
12. **Profile.** The audited customer API does not expose `GET` or `PATCH /api/customers/me`. Agree on the current-customer resource and enable only the fields Laravel can read or update. Keep personal details and credentials out of persistent browser storage and clear the rendered customer state on sign-out.
13. **Addresses.** Manage addresses accessible by `Checkout.addressId`.
14. **Reminders.** Manage annual occasion reminders.
15. **Balance.** Return current balance and transaction history.

The Next.js server calls `POST /api/customers/session` to exchange an email and
password for an opaque, one-hour session ID. Laravel stores the encrypted
customer credential in its database. A storefront instance can use the ID in
the JSON body of `POST /api/customers/session/restore` to retrieve the identity,
expiration and bearer credential, or `DELETE /api/customers/session/bff` to
revoke it. All three calls use `VF_API_BASE`, `VF_ORIGIN`, and the per-store
`VF_BFF_SECRET` from the deployment environment.

For a configured live storefront, the localized sign-in and account pages
use the same-origin `/api/customer-session/` endpoint. Sign-in exchanges an
email and password and sets a Secure, HttpOnly, host-only session cookie.
Sign-out revokes the Laravel session before clearing the cookie. Both
mutations require the exact configured `VF_ORIGIN`, and sign-in accepts
JSON only. The account shell contains no serialized private identity; the
browser reads the current ID, email and expiration through the same-origin
`GET /api/customer-session/?identity=1` operation. It clears identity on
page hide and revalidates on return and expiry. Its sign-out JSON includes
the expected customer ID; the BFF rejects a switched customer before
revocation. Session replies are private and non-cacheable.
Registration, recovery, verification, and profile editing stay unavailable
until their Laravel contracts are verified. The missing authorized profile,
address and reminder capabilities are tracked in [Vendra #293](https://github.com/misaf/vendra/issues/293).

For [live customer sign-in #648](https://github.com/misaf/vendra-design-system/issues/648) test each
step in English and Persian. Establish a session, reload a private route, expire the credential,
then check sign-out and switching to a second customer. Include separate tenants with the same
customer identifier. An unauthenticated direct visit must return no private data.

**Saved items.** Laravel exposes the customer's wishlists through `GET /api/customers/wishlists`. The storefront uses the list marked `isDefault`. `POST /api/customers/saved-items` accepts `sellableType: "product"` and the numeric catalog `sellableId`. It returns the default wishlist with its items and is safe to repeat for the same product. `DELETE /api/customers/saved-items/{id}` uses the nested saved item's `id` and returns `204`. The API requires Sanctum authentication. Laravel scopes the lists to the active tenant and signed-in owner. [Laravel wishlist API](https://github.com/misaf/vendra/tree/3.x/packages/vendra-wishlist-api)

Set `VF_WISHLIST_ENABLED=1` after deploying Laravel's storefront-session authorization for the three wishlist operations and verifying live sign-in. The same-origin `/api/customer-wishlist/` endpoint restores the existing HttpOnly session on the server for each request. Writes require the configured storefront Origin and the customer ID from the last successful list read. A changed identity rejects a stale write. Responses are private and non-cacheable. Save controls appear after the authenticated list loads, and the saved/account lists resolve localized product details by numeric catalog ID. Malformed or expired snapshots fail closed; an unavailable catalog record can still be removed using its actual saved-item ID. Demo saved items stay in the demo.

### Orders

**Authenticated history and tracking.** The account page lists the signed-in customer’s orders by
page. Each order links to `/track/?order=<id>` using its numeric Laravel resource ID. Laravel
scopes `GET /api/sales/orders` and `GET /api/sales/orders/{id}` to the current tenant and order
owner. The storefront uses Laravel’s status, purchased line snapshots, totals, delivery fee, and
any scheduled delivery date returned by the detail operation. The storefront uses the shared
[order status labels](../src/storefront/orders/order-status.js) for customer-facing status.

Set `VF_ORDER_HISTORY_ENABLED=1` after deploying Laravel’s storefront-session authorization for both
order reads and verifying sign-in. The same-origin `/api/customer-orders/` endpoint restores the
existing HttpOnly session on the server. It returns private, non-cacheable responses containing
order summaries or an owned detail. The response omits recipient contact details, addresses,
payment references, card messages, and raw line metadata. Guest tracking requires a separate
authorization contract.

### Store settings

18. **Tenant settings.** Provide branding, theme, contact channels, address and pin, weekly opening hours and dated exceptions, currency, ordered payment methods, enabled features, and ordered locales with an explicit default. See [locale configuration](STOREFRONT.md#storefront-locales).

### Marketing

19. **Promo codes.** Validate the code against the cart and return the discount.

The optional Newsletter API accepts guest `POST /api/marketing/newsletter-subscriptions` with an email and an optional name. The live form sends the email with a null name and explains that subscribing opts in to newsletter emails. Laravel resolves the tenant from the configured storefront `Origin` and returns `204 No Content` for new, repeat, and restored subscriptions. Validation failures return `422`. Laravel throttles requests at ten per minute and returns `429`; behind a proxy the effective limit depends on the client IP Laravel sees. The browser displays localized feedback for validation, throttling, and backend failures. [Laravel newsletter contract](https://github.com/misaf/vendra/blob/3.x/packages/vendra-newsletter-api/README.md)

### Content

**FAQ.** Live storefronts read `GET /api/content/faq-categories` and `GET /api/content/faqs` server-side using the configured storefront origin and route locale. The storefront follows pagination for both collections, groups active FAQs under active categories by ID, and sorts both by their saved positions. Localized descriptions can be strings or Tiptap documents. Empty and unavailable collections have localized states. [Laravel FAQ API](https://github.com/misaf/vendra/tree/3.x/packages/vendra-faq-api)

The live journal reads `GET /api/content/blog-posts` as JSON-LD with the configured tenant `Origin` and the route locale in `Accept-Language`. Laravel scopes both the collection and numeric-ID detail endpoint to active posts in active categories. The collection follows Hydra pagination. Article routes use the collection's `slug` filter, which matches the active locale. Laravel returns all slug translations, so the language switch can link to the same article's translated slug. If that slug is missing, the switch opens the journal index in the destination language. [Laravel resource](https://github.com/misaf/vendra/blob/3.x/packages/vendra-blog-api/src/ApiResource/BlogPostResource.php) · [Publication scope](https://github.com/misaf/vendra/blob/3.x/packages/vendra-blog-api/src/State/BlogPostLinksHandler.php)

20. **Rich content.** Laravel exposes localized `name`, `slug`, and `description`. The description can be a Tiptap document or a legacy string. The journal renders text, headings, quotes, lists, and public images from the document. It derives a list excerpt from the first paragraph or quote. A dedicated localized summary and publication timestamp remain open. `createdAt` and `updatedAt` record storage dates. [Laravel mapper](https://github.com/misaf/vendra/blob/3.x/packages/vendra-blog-api/src/State/BlogPostMapper.php)
21. **Journal extras.** Laravel lists public `multimedia` attachments. The storefront accepts embedded records and resolves JSON-LD references through the same tenant using `GET /api/content/multimedia/{id}`. Media supplies `url`, `mimeType`, and localized `alt` when available. The storefront uses the first usable attached image for the cover. An explicit cover designation and related products remain open. Home, Journal cards and articles share localized creation-date formatting when the resource supplies `createdAt`. Separate publication timestamps are not inferred. [Multimedia resource](https://github.com/misaf/vendra/blob/3.x/packages/vendra-multimedia-api/src/ApiResource/MultimediaResource.php)
22. **Policy placeholders.** Expose the store settings and delivery rules needed to render current fees, zones, slots, contact details, and hours.

### Inquiries

23. **Phone-only messages.** Allow a nullable email when a phone number is supplied.
24. **Wedding inquiries and policies.** The demo places event details in the message. Laravel validates optional inquiry occasions against tenant settings. The public custom-page resource has active localized content, but fixed policy-document references and wedding content/inquiry intent are missing ([Vendra #292](https://github.com/misaf/vendra/issues/292)). Until those capabilities exist, the live policy and wedding routes return the localized unavailable state; footer policy links and consent remain disabled.
25. **Exchange rates.** A store switching beyond Rial and Toman needs rates, decimal precision, formatting, and an update timestamp.

### Storefront API contracts

The Demo provider reads sample featured products from local configuration. The Laravel homepage reads the curated public featured-products collection in backend order. Live shell trust seals come from the tenant-scoped settings API; sample stores retain their configured fixture seals. The counter polls the full catalog for stock and shares bag links using `bag/?lines=…`.

- **B26. Reviews.** `GET /api/catalog/product-reviews?productId={id}` lists published reviews with a rating and optional localized text. The product exposes `reviewCount` and `averageRating`. Store administrators moderate reviews in the product editor. [Vendra #125](https://github.com/misaf/vendra/pull/125)
- **B27. Customer uploads.** Authenticated customers can send a multipart `file` to `POST /api/customer/media`. It accepts JPEG, PNG, or WebP up to 5 MiB and 4096 pixels per side. The response includes a private media reference as a UUID. [Vendra #120](https://github.com/misaf/vendra/pull/120)
- **B28. Earlier prices.** Active promotions expose `compareAtMinorAmount` in the selling currency and optional `saleStartsAt` and `saleEndsAt` timestamps. The start is inclusive and the end is exclusive. [Vendra #116](https://github.com/misaf/vendra/pull/116)
- **B29. Trust seals.** `GET /api/storefront/settings` returns the active tenant's `trustSeals` with `kind`, `verificationUrl`, and `imageUrl`. Unconfigured tenants return an empty list. The shared shell validates supported public URL schemes and preserves the exact configured issuer URLs. [Vendra #118](https://github.com/misaf/vendra/pull/118)
- **B31. Analytics.** `POST /api/storefront/analytics` accepts consented batches of up to 20 events and 64 KiB from a configured storefront origin. Events use ISO currency codes. Keep names, phones, addresses, and card messages out of the payload. Send the JSON string as `text/plain` with `sendBeacon` to avoid a cross-origin preflight. The [storefront client](../src/platform/browser/integrations/analytics.js) leaves `VF_STORE.analyticsUrl` unset by default and currently sends an `application/json` blob. [Vendra #119](https://github.com/misaf/vendra/pull/119)
- **B32. Featured products.** `GET /api/catalog/featured-products` returns public products in the tenant's curated order. Sold-out products keep their position and expose `inStock: false`. [Vendra #117](https://github.com/misaf/vendra/pull/117)
- **B33. Category photos.** Inline category media can include responsive `category-square` image candidates with dimensions and localized alternative text. [Vendra #121](https://github.com/misaf/vendra/pull/121)
- **B34. Display photos.** Public product media can include `counter-display` image candidates up to 2400 pixels wide. Existing media URLs remain available as fallbacks. [Vendra #121](https://github.com/misaf/vendra/pull/121)
- **B35. Stock refresh.** `GET /api/catalog/product-stock` and `GET /api/catalog/product-stock/{id}` return compact records with `id`, `inStock`, and `quantity`. Match `id` to the catalog product ID. [Vendra #115](https://github.com/misaf/vendra/pull/115)
- **B36. Counter handover.** `POST /api/sales/cart-handoffs` issues a 15-minute token for up to 20 product selections. The customer uses `POST /api/sales/cart-handoffs/redeem` once while signed in. Redemption checks current prices and stock and returns a separate cart. [Vendra #124](https://github.com/misaf/vendra/pull/124)

### Online payment and wallet top-ups

The audited order HTTP resource provides the order's fulfillment state and a payment reference.
It does not provide authoritative payment state, amount paid, or a customer-scoped lookup by
order number. A returned order number must be looked up through the verified customer session
before the payment return is enabled. Keep the outstanding [Laravel contract #96](https://github.com/misaf/vendra/issues/96)
as the release gate for [#441](https://github.com/misaf/vendra-design-system/issues/441).

30. **Online payment.** Checkout still needs to return the order number and a `payment` redirect with `url`, `method`, and `fields`. Laravel must verify the provider callback once and return the browser to `/<lang>/checkout/?payment=return&order=<number>`. The customer needs to read payment status by order number and request a new redirect for the same order after a failed or cancelled payment via `POST /api/sales/payments`. Wallet top-ups also need server confirmation. The storefront simulates the bank flow. [Order payments #96](https://github.com/misaf/vendra/issues/96) · [Wallet top-ups #106](https://github.com/misaf/vendra/issues/106)

### Repeated requests

37. **Idempotency keys.** Checkout and inquiries send a UUID `Idempotency-Key`. The [browser helper](../src/platform/browser/integrations/idempotency.js) reuses the key for the same request fingerprint and scope while the attempt is unsettled. It persists the fingerprint and key when storage is available. The [checkout retry work](https://github.com/misaf/vendra-design-system/issues/435) owns persisting the original payload across reloads. Reads time out after 10 seconds and writes after 20 seconds.

   Vendra scopes checkout replay to the tenant and customer. Retrying a committed checkout with the same key and payload returns the original order with HTTP 201. Reusing the committed key with a different payload returns HTTP 409. Inquiry replay still needs backend support. Verify checkout recovery on the deployed tenant. [Vendra #114](https://github.com/misaf/vendra/pull/114) · [Laravel checkout replay verification](ORDER-CONTRACT.md#lost-response-checkout-replay)

### Channels

38. **Attribution.** Consented `page_view` and `purchase` events include UTM fields and the referrer host. Reporting can join `purchase.transaction_id` to the order. Storing attribution directly on the order needs a separate checkout contract.
