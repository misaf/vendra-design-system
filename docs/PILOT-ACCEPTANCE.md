# Bilingual purchase flow audit

This audit covers the Next.js purchase flow in [#367](https://github.com/misaf/vendra-design-system/issues/367). The [export smoke suite](../e2e/smoke/export.spec.mjs) uses sample products and a local HTTP stub. Live pilot acceptance requires the same outcomes against the florist's Laravel deployment.

| Requirement | Current storefront | Live pilot acceptance |
| --- | --- | --- |
| Catalog and cart | The demo keeps search, filters, pagination, and product configuration in the URL. Its browser bag survives route changes, reloads, and language switches. The deployed Laravel catalog mode is read-only. | Load the florist’s products and settings under [#250](https://github.com/misaf/vendra-design-system/issues/250). Verify that a Laravel-issued cart preserves configured lines across those transitions. The demo checkout stub accepts the browser flow's empty `cartToken`. |
| Price and delivery review | The bag reprices against the bundled catalog and calculates delivery from store rules. The export test changes the bag total and checks that checkout requires review. Delivery requires an explicit available slot and uses the store clock. | Show Laravel’s item and delivery totals before payment. If its quote changes or expires, show the replacement and require a new review before an order is created. |
| Submission and recovery | The stubbed checkout flow displays an unconfirmed state after a lost response. An in-page retry resends the original payload and key. | Confirm Laravel returns the original order for the same tenant, customer, payload, and key. Exercise recovery after a timeout and a reload against staging. [Replay prerequisites](./ORDER-CONTRACT.md#lost-response-checkout-replay) |
| Payment and tracking | The export tests exercise a card-transfer order with a checkout stub and an online return with an order-status stub. The tracking screen can open the demo order in the same browser. | Confirm the florist’s payment method and verify pending and confirmed states against Laravel. Verify that tracking works from a second browser with authorized details. |

The [Laravel order contract](./ORDER-CONTRACT.md) records the verified cart, quote, checkout, tracking, and payment behavior. Require a Laravel-issued order number for pilot checkout success so the shopper can use it for recovery and tracking.

[PR #372](https://github.com/misaf/vendra-design-system/pull/372) reports two Laravel findings relevant to [#365](https://github.com/misaf/vendra-design-system/issues/365). A replay returned HTTP 422 after the initial request created an order, and an increased delivery fee was accepted at submission without renewed review. Both need fixed behavior and staging acceptance before this flow can qualify for the pilot.

Run the export tests locally with Node 22 and Playwright Chromium.

```sh
npm ci
npm run build:demo
npm run test:smoke:demo
```
