# Laravel order contract for the florist pilot

The [pilot audit](PILOT-AUDIT.md) covers launch readiness. This guide records the backend behavior verified by local HTTP tests with in-memory SQLite on [Laravel `650c974`](https://github.com/misaf/vendra/tree/650c97403052b87a5fec7227a3a1f7183cfa5909) and the separate replay probe below. Verify the chosen payment method and the complete flow in staging. [Contract issue #365](https://github.com/misaf/vendra-design-system/issues/365)

## Order trace and backend changes

| Step | Verified in the audit | Still needed |
| --- | --- | --- |
| Product | `GET /api/catalog/products?token=…` finds the exact product code. Seeded line metadata survived checkout. Laravel priced the product and quantity. [Pricing processor](https://github.com/misaf/vendra/blob/650c97403052b87a5fec7227a3a1f7183cfa5909/packages/vendra-order-api/src/State/PlaceOrderProcessor.php#L134-L167) | Validate and price size and add-on choices on the server. |
| Cart | Sanctum scopes cart list and detail to the customer. Checkout requires a nonempty, unexpired cart that the customer owns. [Cart resource](https://github.com/misaf/vendra/blob/650c97403052b87a5fec7227a3a1f7183cfa5909/packages/vendra-cart-api/src/ApiResource/CartResource.php) | Issue carts to the storefront and support line writes, server totals, and continuity across refresh and language changes. |
| Delivery | Quotes return zone, distance, fee, currency, and a manual-quote flag. The schedule returns dates and active slots. Checkout rejected a past date and accepted a changed fee. The quote ID `current` has no expiry. [Quote processor](https://github.com/misaf/vendra/blob/650c97403052b87a5fec7227a3a1f7183cfa5909/packages/vendra-delivery-api/src/State/QuoteDeliveryProcessor.php) | Bind the quote to checkout. Surface a changed or expired quote and a closed slot before order or inventory writes. |
| Checkout | Authenticated `POST /api/sales/checkout` returns the created order and totals. At the original audit revision, retry returned `422` on the consumed cart. See the [verified replay](#lost-response-checkout-replay). [Checkout processor](https://github.com/misaf/vendra/blob/650c97403052b87a5fec7227a3a1f7183cfa5909/packages/vendra-order-api/src/State/PlaceOrderProcessor.php) | Verify the deployed tenant and storefront recovery before enabling customer ordering. |
| Payment and tracking | Checkout stores the gateway and payment reference. Audited order detail by numeric ID returned `200` for the owner and `404` for another customer. The audited response exposes order status. [Order resource](https://github.com/misaf/vendra/blob/650c97403052b87a5fec7227a3a1f7183cfa5909/packages/vendra-order-api/src/ApiResource/OrderResource.php) | Confirm who updates manual payment status. Online payment also needs a redirect, repeat-safe callback, and authorized payment status by order number. Define guest tracking separately if offered. |

Laravel owns authoritative amounts, inventory, delivery, orders, payments, and wallet balances. The storefront collects choices and presents those results. See [API requirements](API.md#cart-and-checkout) and the [purchase acceptance checks](PILOT-AUDIT.md#bilingual-purchase-acceptance).

## Live offline checkout

On a live storefront, set `VF_ORDERING_ENABLED=1` after the test tenant passes
the purchase checks. The storefront also needs the shared customer session
configuration. Laravel must have an active tenant transaction gateway with
slug `bank-transfer` and a configured delivery band for the test destination.
The receipt confirms order placement and records any supplied transfer
reference. Payment verification remains a separate store operation.

- `GET` and `PUT /api/storefront/bag` read or update the signed-in customer's
  storefront cart. Laravel returns current stock eligibility and prices.
- `POST /api/storefront/checkout/review` returns the reviewed items, delivery
  fee, total, and an opaque identifier scoped to the tenant and customer.
  Laravel rejects locations that need a manual quote.
- `POST /api/storefront/checkout` takes the exact review and its idempotency
  key. Uncommitted reviews expire after 15 minutes. A change to the cart,
  currency, unit price, stock eligibility, or delivery fee requires another
  review. A committed request returns the original receipt on retry.
- The storefront stores the opaque review and key for unresolved attempts in
  the browser tab and restores them only for the same storefront and
  authenticated customer.

## Adapter and verification

The [server adapter](../src/platform/server/laravel/index.mjs) composes transport with feature decoders for catalog, cart, delivery, and orders. Its [factory](../src/platform/server/laravel/for-storefront.ts) receives a tenant origin, locale, and optional customer token. Laravel returns amounts in the indicated currency's minor units.

The [fixture-based contract tests](../tests/laravel-order-contract.test.mjs) cover request shape, decoded amounts and metadata, validation, caller-initiated retry, and access. Run `node --test tests/laravel-order-contract.test.mjs`. At the pinned revision, 42 Laravel tests also passed. Use staging to confirm server cart creation, quote expiry, replay, and the chosen payment method.

Regenerate the types by saving the output of `php artisan api:openapi:export` from the Laravel checkout. Run this command with the export path and matching full commit SHA:

```sh
node tools/build/generate-vendra-api-types.mjs /path/to/laravel-openapi.json 650c97403052b87a5fec7227a3a1f7183cfa5909 > src/platform/server/laravel/openapi.generated.d.ts
```

The snapshot describes the two POST inputs as their responses. Runtime adapters decode the observed `QuotedDelivery` and `Order` results. [Schema provenance #162](https://github.com/misaf/vendra-design-system/issues/162)

## Lost-response checkout replay

[#439](https://github.com/misaf/vendra-design-system/issues/439) verified committed checkout replay
on [Laravel `c8ba338`](https://github.com/misaf/vendra/tree/c8ba33889bd2f761f39b37e9be9dcaa87da6660e)
with PHP 8.4 and an isolated in-memory SQLite database. The order API suite passed all 31 tests.
The replay case commits the first checkout through the Laravel HTTP kernel and discards its
response. The same tenant and customer retry with the same payload and `Idempotency-Key`. Laravel
returns HTTP 201 and the original order number. Exactly one order exists, two units leave stock,
and the cart is empty. The suite also checks that changing the payload with the same key returns
409 and that the accepted result is scoped to the tenant and customer.

The earlier [probe on Laravel `c1fb736`](https://github.com/misaf/vendra/tree/c1fb73611c196dcf0e814e0616e74e7e958a1515)
returned 422 after checkout consumed the cart. [Vendra #114](https://github.com/misaf/vendra/pull/114)
added the committed checkout replay exercised by the current test.

### Repeat the acceptance test

With the locked Composer dependencies installed, run this from the Laravel repository root:

```sh
APP_ENV=testing DB_CONNECTION=sqlite DB_DATABASE=:memory: DB_URL= \
  APP_KEY="base64:$(php -r 'echo base64_encode(random_bytes(32));')" \
  php artisan test --compact packages/vendra-order-api/tests/Feature/CustomerOrderApiTest.php
```

The storefront adapter contract fixture models the verified 201 replay. The browser fixture checks
that retries retain the original request. [#435](https://github.com/misaf/vendra-design-system/issues/435)
covers durable storefront attempts and [#441](https://github.com/misaf/vendra-design-system/issues/441)
covers the payment return. Validate the deployed tenant before enabling customer ordering.
