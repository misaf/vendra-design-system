# Laravel order contract for the florist pilot

The [pilot audit](PILOT-AUDIT.md) covers launch readiness. This guide records the backend behavior verified by local HTTP tests with in-memory SQLite on [Laravel `650c974`](https://github.com/misaf/vendra/tree/650c97403052b87a5fec7227a3a1f7183cfa5909) and the separate replay probe below. Verify the chosen payment method and the complete flow in staging. [Contract issue #365](https://github.com/misaf/vendra-design-system/issues/365)

## Order trace and backend changes

| Step | Verified in the audit | Still needed |
| --- | --- | --- |
| Product | `GET /api/catalog/products?token=…` finds the exact product code. Seeded line metadata survived checkout. Laravel priced the product and quantity. [Pricing processor](https://github.com/misaf/vendra/blob/650c97403052b87a5fec7227a3a1f7183cfa5909/packages/vendra-order-api/src/State/PlaceOrderProcessor.php#L134-L167) | Validate and price size and add-on choices on the server. |
| Cart | Sanctum scopes cart list and detail to the customer. Checkout requires a nonempty, unexpired cart that the customer owns. [Cart resource](https://github.com/misaf/vendra/blob/650c97403052b87a5fec7227a3a1f7183cfa5909/packages/vendra-cart-api/src/ApiResource/CartResource.php) | Issue carts to the storefront and support line writes, server totals, and continuity across refresh and language changes. |
| Delivery | Quotes return zone, distance, fee, currency, and a manual-quote flag. The schedule returns dates and active slots. Checkout rejected a past date and accepted a changed fee. The quote ID `current` has no expiry. [Quote processor](https://github.com/misaf/vendra/blob/650c97403052b87a5fec7227a3a1f7183cfa5909/packages/vendra-delivery-api/src/State/QuoteDeliveryProcessor.php) | Bind the quote to checkout. Surface a changed or expired quote and a closed slot before order or inventory writes. |
| Checkout | Authenticated `POST /api/sales/checkout` returns the created order and totals. A retry of a committed request returned `422` on the consumed cart. [Checkout processor](https://github.com/misaf/vendra/blob/650c97403052b87a5fec7227a3a1f7183cfa5909/packages/vendra-order-api/src/State/PlaceOrderProcessor.php) | Replay the original order in the same tenant and customer scope. Cover lost responses, concurrent retries, and changed payloads. |
| Payment and tracking | Checkout stores the gateway and payment reference. Audited order detail by numeric ID returned `200` for the owner and `404` for another customer. The audited response exposes order status. [Order resource](https://github.com/misaf/vendra/blob/650c97403052b87a5fec7227a3a1f7183cfa5909/packages/vendra-order-api/src/ApiResource/OrderResource.php) | Confirm who updates manual payment status. Online payment also needs a redirect, repeat-safe callback, and authorized payment status by order number. Define guest tracking separately if offered. |

Laravel owns authoritative amounts, inventory, delivery, orders, payments, and wallet balances. The storefront collects choices and presents those results. See [API requirements](API.md#cart-and-checkout) and the [purchase acceptance checks](PILOT-AUDIT.md#bilingual-purchase-acceptance).

## Adapter and verification

The [server adapter](../src/platform/server/laravel/index.mjs) composes transport with feature decoders for catalog, cart, delivery, and orders. Its [factory](../src/platform/server/laravel/for-storefront.ts) receives a tenant origin, locale, and optional customer token. Laravel returns amounts in the indicated currency's minor units.

The [fixture-based contract tests](../tests/laravel-order-contract.test.mjs) cover request shape, decoded amounts and metadata, validation, caller-initiated retry, and access. Run `node --test tests/laravel-order-contract.test.mjs`. At the pinned revision, 42 Laravel tests also passed. Use staging to confirm server cart creation, quote expiry, replay, and the chosen payment method.

Regenerate the types by saving the output of `php artisan api:openapi:export` from the Laravel checkout. Run this command with the export path and matching full commit SHA:

```sh
node tools/build/generate-vendra-api-types.mjs /path/to/laravel-openapi.json 650c97403052b87a5fec7227a3a1f7183cfa5909 > src/platform/server/laravel/openapi.generated.d.ts
```

The snapshot describes the two POST inputs as their responses. Runtime adapters decode the observed `QuotedDelivery` and `Order` results. [Schema provenance #162](https://github.com/misaf/vendra-design-system/issues/162)

## Lost-response checkout replay

[#439](https://github.com/misaf/vendra-design-system/issues/439) repeated the checkout probe against
[Laravel `c1fb736`](https://github.com/misaf/vendra/tree/c1fb73611c196dcf0e814e0616e74e7e958a1515)
with PHP 8.4, Laravel 13.43.0, and an isolated in-memory SQLite database. The test used the Laravel
HTTP kernel and discarded the first response after the endpoint committed a `201` order.

The same tenant and customer retried with the original payload and `Idempotency-Key`. Laravel
returned `422` on `cartToken` without an order number. The database still held one order for the
cart, and stock stayed at eight after the first checkout removed two units. The consumed-cart
check prevented the retry from reaching a successful response.

The [Laravel replay fix](https://github.com/misaf/vendra/issues/90) must return the original order in the same tenant and customer scope before validating the consumed cart. After the fix lands:

1. Rerun the Laravel acceptance test below and record the backend revision, replayed order number, and order count. [#439](https://github.com/misaf/vendra-design-system/issues/439)
2. Persist the original checkout request and key in the active tenant and customer scope. Verify recovery after a timeout or reload. [#435](https://github.com/misaf/vendra-design-system/issues/435)
3. Use the orders feature to read Laravel's status on payment return and verify that refreshing never resubmits checkout. [#441](https://github.com/misaf/vendra-design-system/issues/441)

The final two steps also complete the checkout ownership trace for [#430](https://github.com/misaf/vendra-design-system/issues/430) and verify the cart-to-orders state boundary for [#433](https://github.com/misaf/vendra-design-system/issues/433).

### Repeat the acceptance test

In a disposable Laravel checkout at the revision above, append this case to
`packages/vendra-order-api/tests/Feature/CustomerOrderApiTest.php`. It uses that file's existing
tenant setup and product factory helper.

```php
it('probes checkout replay after a discarded response', function (): void {
    expect(DB::connection()->getDatabaseName())->toBe(':memory:');

    $user = createTestUser();
    $product = orderApiProduct(price: 4800, quantity: 10);
    $cart = CartFactory::new()->forOwner($user)->createOne();
    CartItemFactory::new()->forCart($cart)->forSellable($product)->createOne(['quantity' => 2]);
    $payload = ['cartToken' => $cart->token, 'currencyCode' => 'USD'];
    $headers = ['Idempotency-Key' => 'f47e2fdf-0171-404e-a34a-0899d85d3e3f'];

    // Release RefreshDatabase's transaction so checkout commits on its own.
    DB::commit();
    $this->actingAs($user)->postJson('/api/sales/checkout', $payload, $headers)->assertCreated();

    expect(DB::transactionLevel())->toBe(0);
    $orders = Order::query()->where('cart_id', $cart->getKey());
    $order = $orders->sole();

    $retry = $this->postJson('/api/sales/checkout', $payload, $headers);

    expect($orders->count())->toBe(1);
    expect($orders->sole()->number)->toBe($order->number);
    expect($product->refresh()->quantity)->toBe(8);
    $retry->assertSuccessful()->assertJsonPath('number', $order->number);
});
```

Run from the Laravel repository root with its locked Composer dependencies installed.

```sh
APP_ENV=testing DB_CONNECTION=sqlite DB_DATABASE=:memory: DB_URL= \
  APP_KEY="base64:$(php -r 'echo base64_encode(random_bytes(32));')" \
  php artisan test --compact packages/vendra-order-api/tests/Feature/CustomerOrderApiTest.php \
  --filter='probes checkout replay'
```

On the pinned revision, the successful replay assertion fails with `422`. To verify the fix, run the same case at the Laravel revision that implements replay.
