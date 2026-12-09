# Live florist pilot audit

Launch a fresh bilingual storefront with one configured Laravel tenant. The pilot succeeds when the florist can fulfill and track a real order and recover an interrupted checkout without creating a duplicate. [Pilot roadmap #363](https://github.com/misaf/vendra-design-system/issues/363)

## Current runtime modes

| Build | Purpose | Smoke test |
| --- | --- | --- |
| `npm run build` | Node-hosted storefront. Use the Laravel catalog in the shared storefront with [tenant API settings](API.md#server-catalog-mode). | `npm run test:smoke:app` and `npm run test:smoke:catalog` |
| `npm run build:demo` | Static export with samples. The Pages build uses the repository base path. | `npm run test:smoke:demo` |

See the [build and smoke commands](STOREFRONT.md#nextjs-development-and-static-export). The catalog smoke test uses a loopback Laravel fixture. Confirm tenant configuration, payment, and fulfillment on the florist's deployment.

## Deployment and ownership

The [florist template](https://github.com/misaf/vendra-storefront-florist/blob/87d3ad53f91656f4307cac56ec4b613ea5846119/README.md#store-configuration) documents one tenant per container. Confirm the deployable, domain, and API mapping before launch. The [cross-repository ownership issue](https://github.com/misaf/vendra-design-system/issues/234) records that boundary.

Configure the florist's settings, contact details, policies, delivery, and payment method. Reuse the [design system](UI.md) for UI and themes. Laravel owns prices, stock, delivery availability, orders, payment verification, and balances.

## Laravel contract findings

The [order contract](ORDER-CONTRACT.md) records the verified endpoints, tenant and customer scope, and open backend requirements. The [API snapshot](API.md) defines demo fixtures.

### Local checkout verification for #365

On the audited Laravel revision, 36 cart, delivery, and order tests passed using in-memory SQLite. Two further checks established these pilot gaps. [PR #372](https://github.com/misaf/vendra-design-system/pull/372)

| Probe | Observed | Required |
| --- | --- | --- |
| Discard a committed checkout response and retry with the same key and payload | Laravel returned `422` on the consumed cart. One order remained and stock was deducted once. | Replay the original order in the same tenant and customer scope. [Reproduction and follow-ups](ORDER-CONTRACT.md#lost-response-checkout-replay) |
| Raise delivery from 1,500 to 2,000 after quoting | Checkout created the order using the new fee. | Surface fee changes, expired quotes, and closed slots for review before order creation. |

## Bilingual purchase acceptance

Run the [purchase flow](https://github.com/misaf/vendra-design-system/issues/367) in English and Persian. The [export smoke suite](../e2e/smoke/export.spec.mjs) uses samples and HTTP stubs. Repeat these checks in staging with the actual Laravel tenant.

| Area | Verify on the live storefront |
| --- | --- |
| Catalog and bag | Load the tenant catalog. Preserve the server cart and configured lines across route changes, reload, and language switching. |
| Price and delivery | Review Laravel item and delivery totals and an available slot. Require renewed review after a price or availability change. |
| Checkout recovery | Drop the initial response after commit. After reload, use the same request and key and verify the original order number and one order. |
| Payment and tracking | Verify pending and confirmed states for the chosen method. Open payment return and authorized tracking in a fresh browser without resubmitting checkout. |

## Implementation and release gates

1. Configure the tenant and review the [launch checklist](https://github.com/misaf/vendra-design-system/issues/204). Confirm session, cart, quote, replay, and payment contracts with the backend owners.
2. Run the bilingual purchase checks on mobile. Exercise [checkout continuity](../e2e/checkout/checkout-continuity.spec.mjs), [delivery timezone](../e2e/delivery/delivery-time-zone.spec.mjs), [timeouts](../e2e/checkout/checkout-timeout.spec.mjs), and [payment return](../e2e/checkout/payment-live.spec.mjs) on the deployed tenant.
3. For [multi-tenant acceptance](https://github.com/misaf/vendra-design-system/issues/368), hit two domains concurrently with overlapping product codes and order IDs. Check catalog, metadata, caches, sessions, carts, order access, and consented analytics for isolation. Verify that unmapped hosts fail safely.
4. Verify live product links, locale switching, canonical and alternate URLs, tracking and payment return. Smoke-test the Pages demo and fulfill one real order on the live tenant.
5. For the counter display, verify one-time handover of product configuration, bag lines, and saved items, and check current prices and offline operation. [Presentation setup](STOREFRONT.md#shop-display-setup)

The [domain cutover checklist](https://github.com/misaf/vendra-design-system/issues/371) applies when replacing an existing storefront. Check previously shared links and rehearse rollback with an existing order and a pending payment return.
