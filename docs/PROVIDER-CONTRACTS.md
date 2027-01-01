# Storefront provider contracts

PR 0 of [#717](https://github.com/misaf/vendra-design-system/issues/717)
establishes the implementation pattern and inventory for
[#723](https://github.com/misaf/vendra-design-system/issues/723).
The corresponding [Vendra configuration decision](https://github.com/misaf/vendra/blob/3.x/docs/storefront-configuration.md)
was agreed in Vendra #285. This matrix is maintained as each workstream migrates.
It records repository behavior and API evidence, rather than asserting that each
endpoint or feature is available in every tenant deployment.

## Ownership and contracts

Storefront features own framework-independent strict TypeScript data and action
contracts, with demo and Laravel implementations. Compose a provider at a
route/application integration boundary. Shared views and view models consume
the same contract, effective capabilities and results. Presentation has no
provider-specific fixtures, Laravel transport, secrets or mode-driven UI
selection. Keep legitimate provider selection in composition and environment
integration.

Use the existing design system (semantic tokens, theme variants and reusable UI)
and React Aria/native HTML for interaction and accessibility. Commerce, content
and provider contracts remain in storefront feature modules. Incrementally
migrate JavaScript hooks/view models when changing their contract. Do not copy
provider implementations or build a global provider graph. Current
[architecture enforcement](../tools/app-dependencies.mjs) traverses runtime
imports, including re-exports and statically resolved dynamic imports. It blocks
fixture access from features and Laravel adapters, server-only access from client
entries, and new presentation identity branches. The
[legacy baseline](../tools/provider-identity-baseline.json) records existing
conditional expressions and occurrence counts; remove entries as the owning
workstream migrates. New features cannot add to it to evade a check.

### Contract conventions

- Represent domain entities using a feature-owned normalized shape. Distinguish
  stable backend IDs (numeric IDs where that operation requires them) from
  public product codes/slugs in links; canonicalize IDs at the boundary, never
  coerce a public code into a numeric reference. Preserve legacy URL identity.
- Keep currency and amount units explicit. Preserve exact authoritative minor
  units (including currencies with zero decimals), quantities in the domain's
  valid increment/unit, and apply locale formatting in presentation. Do not
  compute checkout authority from sample rates or client-side approximations.
- Localized content records carry locale and fallback provenance when needed.
  Preserve backend media references through the existing same-origin proxy;
  absence uses neutral visual placeholders.
- Collections represent normalized query, server-confirmed pagination and
  supported filter/sort semantics. Do not filter only the first fetched page
  to approximate a whole catalog. Use the existing collection decoder.
- Use discriminated results for data, valid empty, disabled, unsupported,
  failed/invalid, unauthorized, missing resource and action validation/conflict
  as appropriate to the feature. Transport failure is not evidence that a
  capability is unsupported. Actions only report success after the authoritative
  response. Preserve order idempotency and confirmed totals.
- Reuse the checked-in [OpenAPI snapshot](../tests/fixtures/vendra-openapi.json),
  [generated wire types](../src/platform/server/laravel/openapi.generated.d.ts),
  [collection decoder](../src/platform/server/laravel/collection.mjs),
  [wire readers](../src/platform/server/laravel/response-fields.mjs)
  and feature-specific decoders (for example
  [catalog](../src/storefront/catalog/laravel/catalog.mjs) and
  [Journal](../src/storefront/content/laravel/journal.ts)).
  The TypeScript wire declarations do not validate unknown responses at runtime.
  Validate structure, field types, required identifiers/enums and semantic
  invariants before exposing normalized data. Unknown additive fields are
  ignored, invalid required fields fail the affected operation. Keep features
  independent of OpenAPI and transport details. No additional generator or
  schema dependency is required for this slice.

## Representative slice — profile and localization

The [store configuration contract](../src/storefront/store/configuration-contract.ts)
is implemented by the [demo provider](../src/demo/store-configuration.ts)
and [Laravel deployment provider](../src/platform/server/configuration/laravel-provider.ts).
The [server composition](../src/platform/server/configuration/store-configuration.ts)
selects the provider and passes normalized serializable public data to both
sessions. The shared shell uses the resulting localized store name and existing
locale settings for language controls; the document uses those settings for
language and direction. Existing richer sample contact presentation and other
legacy shell differences migrate in #724.

The Laravel provider decodes the deployed VF_STOREFRONT_PROFILE allowlist.
Explicit clearing and missing/invalid profiles are distinguishable; neither
renders fallback sample identity in live mode. Trust seals have a separate
existing public settings read, and are not added to the provisioning payload
by this PR. No new Laravel endpoint is required to prove the pattern.

Localization normalizes existing deployment {languages, defaultLanguage}
to {enabledLocales, defaultLocale, multilingual}. Validate identifier support,
unique nonempty languages and an enabled default. The explicit policy must
match the effective multilingual flag. A Persian-only configuration
{defaultLocale: "fa", enabledLocales: ["fa"], multilingual: false} uses RTL
and one language; the English-only case uses LTR. Both providers can use
explicit single-language/bilingual test configurations. Existing legacy
deployments retain their effective language list/default including en/fa
when no authoritative explicit policy has been supplied. Runtime locale
configuration is scoped by the trusted deployment key; providers reject a read for another deployment. The backend persistence
and managed provisioning of effective locale policy are confirmed separate
Vendra work; until supplied, the provider honors the existing deployment shape.
No locale URL architecture changes are introduced.

The compatible redirect for recognized disabled locales is described in the PR 1 section below. Direct unsupported locale segments and missing resources retain existing behavior. Do not create a new URL scheme or reopen #731.

### Runtime mode and configuration precedence

- Static Pages export always selects demo; a server without a live deployment
  configuration retains existing sample mode. Explicit VF_STOREFRONT_MODE=demo
  may be used for a server demo with a public origin and no API base.
- Set VF_STOREFRONT_MODE=laravel on intended live servers. Legacy VF_API_BASE,
  VF_ORIGIN, provisioned profile or BFF service configuration on a non-exported
  server also indicates a live deployment unless
  mode is explicitly demo. Managed Vendra provisioning already provides origin.
  Missing or malformed live API base/origin causes a configuration failure;
  it cannot produce a demo route. Never derive the upstream tenant from user
  input. A missing BFF credential restricts customer operations independently.
- Persisted Laravel intent and existing deployed public settings take precedence
  over frontend presentation defaults. Deployment variables configure the
  network, credentials and deliberate rollout gates. Keep those values private;
  only normalized public profile, locale and feature values cross the RSC
  boundary. Never ship service secrets, access tokens or administrative settings.
- Configuration results distinguish disabled, unsupported, empty, failed and
  unauthorized. Effective feature availability depends on store intent,
  installed/enabled packages, supported operations and operational prerequisites;
  an existing rollout flag can restrict availability, never grant backend
  authorization. Customer-specific authorization is independently evaluated on
  every operation. This slice migrates localization and the profile; later
  workstreams migrate existing feature booleans to feature-owned capabilities
  once evidence establishes their dependencies.
- For new fields, use additive optional semantics and preserve known legacy
  behavior for existing deployments. Unknown capabilities are ignored; missing
  new ones remain unavailable unless a documented legacy integration was already
  enabled. Reject malformed or incompatible fields at the boundary. Coordinate
  backend migration/readers and image versions for a required semantic change.
  Keep settings across redeploy/rollback, legacy profile and Journal flags.
  Use an opaque public schema/revision when Vendra provides one; do not expose
  internal deployment fingerprint or invent a wire version for an existing API.

### Cache and composition

The route/server composition owns provider choice; client components receive
serializable models and use the same normalized values for SSR and hydration.
Static demo build/export uses deterministic model inputs and its Pages base path.
Runtime configuration is request-scoped (React cache); do not key a shared
cache by only the front-end theme slug. Any future shared public configuration
cache includes resolved store, storefront, locale, schema and public revision,
and gets invalidated after published configuration changes. Legacy provisioned
snapshots change through Vendra deployment/reconciliation. Use a last-known
valid public snapshot only within the same tenant and revision if the product
explicitly defines a bounded outage policy. Never reuse stale authority.

Laravel HTTP transport supplies the configured storefront Origin and route
locale, uses no-store, refuses redirects and checks backend URL scope. Public
catalog/content cache keys, if introduced in later sections, also include query,
filters, sorting and pagination. Price and inventory displayed from reads cannot
authorize checkout. Customer session, cart, order, wishlist and checkout are
private and non-shared, with current session restored and checked by Laravel.
Preserve existing BFF cookie scope, CSRF/Origin checks and idempotent writes.
No provider error falls back to demo.

## Route and feature inventory

Routes below are relative to the existing /{locale}/ prefix unless stated.
For all supported routes, the target is common presentation and provider
contracts; the listed workstreams own migration and verification. API paths
are prefixed by /api; see [API](API.md), [order contracts](ORDER-CONTRACT.md)
and [Vendra API documentation](https://github.com/misaf/vendra/blob/3.x/docs/storefront-api.md).
Differences in actual data, locale, capabilities and authenticated identities
are intentional; different presentation for the same supported capability is
a parity gap.

| Route/feature | Demo today | Laravel today / evidence | Target and owner |
| --- | --- | --- | --- |
| Root /, /{locale}/ and locale switch | Configured default, local languages | Locale loader and live config; legacy locale defaults | Shared effective language, direction, canonical alternates, disabled-link behavior; #723/#724 |
| Global header/footer/announcement, mobile navigation, trust seals and consent | Configured sample links, categories, announcement and seals | Shared shell, deployed profile, real category links and Vendra /storefront/settings for published seals; absent merchant announcement/brand assets omitted | Shared shell contract delivered in #724; approved merchant settings gap Vendra #287, published policies #728 |
| Homepage | Featured products, ready-to-send, occasions, studio/weddings, Journal, newsletter | /catalog/products, /catalog/product-categories, Journal and optional newsletter; partial layout | Shared supported sections with real catalog/featured-products and published content, no sample promises; #725 |
| shop/, shop/{category}/, search/ | Sample catalog, filters, sorts, query and pagination | /catalog/products, /catalog/product-categories, prices/stock; live search and pagination | Shared catalog cards and appropriate authoritative filters, categories and sorting; #726 |
| product/{code}/ | Gallery, configurable options, prices and purchase controls | Live product decode, prices, stock, media; supported buying gated | Shared purchase UX, backend-supported options and totals; #727 |
| products/ and products/{slug}/ legacy | Existing demo link/fallback compatibility | Existing live route redirects with product lookup | Retain exact existing URL compatibility; verify in #726/#727 |
| journal/, journal/{post}/ | Sample published stories and metadata | /content/blog-posts (active) and persisted Journal opt-in, public media | Common Journal list/detail, metadata, honest empty/error states; #728 |
| faq/ | Sample FAQ | /content/faqs, /content/faq-categories | Common grouped FAQ and contact links; #728 |
| contact/ | Sample details and simulated/fixture form | Public profile plus /support/inquiries; genuine success/errors | Shared presentation with tenant details and validated submissions; #728 |
| weddings/ | Sample merchandising and inquiry | Unsupported live presentation/contract not confirmed | Show only merchant-enabled content and supported inquiry operation; #728 |
| policy/, policy/{document}/ | Sample policy documents | Live policy screen unavailable; /content/custom-pages exists; published references/semantics unconfirmed | Shared tenant-published policies, no fabricated legal content; #728 |
| signin/, account/ | Demo identity and profile | /customers/session and restore operations via BFF; authenticated/anonymous distinctions | Shared identity/account UX preserving actual authorization; #729 |
| saved/ | Demo locally saved products | /customers/wishlists and /customers/saved-items with eligible authenticated session/rollout | Shared save controls/list/empty/unauthorized behavior; #726/#729 |
| bag/, checkout/ | Sample cart/delivery/payment flows | /storefront/bag, /storefront/checkout/review and /storefront/checkout, customer scope and offline bank-transfer method; rollout gated | Shared bag, delivery review, order summary and action UI; authoritative offline checkout; #729 |
| track/, track/{id}/ | Demo tracking, local sample order | /sales/orders and /sales/orders/{id} with authenticated session and history rollout; existing legacy tracking routes | Shared order cards, tracking layout, actual lifecycle and auth/error states; #729 |
| error/, not found, catch-all | Demo static export fallback and route restoration | Next errors/404; failed catalog notices | Localized honest states and preserve route restoration where supported; each feature owner |
| presentation/, query previews, gifts/moment/custom/care special screens | Demo presentation/preview and feature samples | Live availability unconfirmed or intentionally unavailable | Audit direct entry; keep demo-only special presentations explicitly supported by demo capability; no live sample content; #724–#729 as applicable |
| Gallery/component source fixtures, Pages export/service worker | Demo design-system and static distribution tooling | Not customer business functionality | Preserve design-system fixture isolation and static export; #723/#730 |

Direct API integration endpoints in the Next application are not storefront
presentation routes. They still require provider/tenant boundaries.

| Integration route in src/app/api | Existing purpose | Dependency / owner |
| --- | --- | --- |
| health/ | Container health check | Existing deployment runtime; #732 operational verification |
| recent-products/ and storefront-media/ | Live normalized product data/media with scoping | Catalog/media; #726/#727/#728 |
| customer-session/ | Cookie/BFF customer session lifecycle | Vendra customer-session credentials and authorized tenant; #729 |
| customer-wishlist/ | Protected wishlist reads/mutations | Wishlist opt-in and customer authorization; #726/#729 |
| customer-ordering/, customer-orders/ | Protected cart, offline checkout, order history and tracking | Order/cart/delivery APIs and auth, prices/stock authoritative; #729 |
| newsletter-subscriptions/, storefront-inquiries/ | Validated submissions | Newsletter/inquiry APIs and relevant rollout/merchant intent; #725/#728 |

No backend requirements are inferred from a missing link, disabled feature,
empty collection or unauthorized result. Verify existing package/API availability
and actual wire shape when the consuming workstream starts. Confirmed foundation
dependencies are the Vendra persisted storefront language policy (new stores
single-language, migrated legacy locales preserved), and a compatible public
settings contract for future approved merchant controls. The latter is not a
request for a new endpoint. Theme and component migration is coordinated with
#730/#733 after parity; instrumentation and budgets with #732. Online payments,
wallet top-ups and payment return (#441, Vendra #96/#106) are excluded.

## Verification and migration order

Run the existing required CI: npm run check, npm test (both TS configurations,
import graph and unit tests), production server/loopback Laravel catalog smoke,
demo export smoke, desktop/mobile browser suites, visual and performance checks.
[Provider conformance tests](../tests/store-configuration.test.mjs) exercise
equivalent profile/locale fixtures, one/two languages, malformed/unknown settings,
legacy compatibility, tenant selection and invalid mode. [Browser configuration
smoke](../e2e/smoke/store-configuration.spec.mjs) exercises the actual production
server in both modes with English-only/Persian-only responsive cases and invalid
live configuration. Existing bilingual smoke suites check catalog/profile,
customer flows, static routes and exported bundles. Loopback API fixtures are
deterministic tests, not evidence of actual Laravel deployment behavior. The
backend [integration test](https://github.com/misaf/vendra/blob/3.x/packages/vendra-store/tests/Feature/DesignSystemStorefrontIntegrationTest.php)
is a managed-container compatibility check with a controlled API fixture.
Repeat profile/locale, effective features and authorized flows against an actual
Laravel deployment as part of the consuming rollout and same-revision #717
acceptance. Test two stores; neither may access private or cached data of the other.

After this PR, move #724 header/footer/navigation to Ready once accepted, then
#725 homepage, #726 catalog, #727 product details, #728 content and #729
account/commerce in order. Update this matrix and remove the relevant legacy
branch baseline entries as each feature migrates. Close #717 only after all
applicable workstreams pass and the same frontend revision is verified on Pages
and real Laravel staging. Keep modernization and quality work in their own
approved sections.

## PR 1 — shared shell

The [shell contract](../src/storefront/shell/shell-contract.ts) carries normalized
profile/contact, ordered supported destinations, category results, trust-seal
results, announcement, policy/consent capability and theme assets. It describes
public view inputs rather than a new Laravel wire schema. Runtime availability
determines which routes are offered; the same UI renders both providers.
The session composition supplies the current bag badge count and account/saved
availability; the shell does not infer a provider from those values.

The Laravel adapter reads the existing active product category collection via
the same JSON:API pagination/decoder as the catalog (without media includes),
and the existing tenant-scoped /api/storefront/settings trust-seal resource.
Both requests use the configured store Origin. A missing, malformed or failed
collection produces no invented links or seals; the Shop destination remains
available where the catalog capability is enabled. Links use localized names
and existing slugs, constrained destination identifiers and supported group
ordering. Rejected URL schemes and inactive categories never render links.
The shared default header includes Shop, supported Weddings/Journal and available FAQ/contact destinations. The demo fixture explicitly selects its existing compact header order; equivalent configured navigation renders the same links in both modes. Account and tracking appear in the shared menu/footer as available. Footer category shortcuts use the first four supplied active
categories and the all-products destination. The sample adapter preserves the
existing sample selection and richer contact copy.

Profile absence in Laravel uses an empty public contact/brand model (the home
link retains a localized accessible label). Announcements and brand asset
overrides appear only with supported data; current Laravel profile exports no
merchant announcement or logo. Current public policies are not wired into
the live policy screens, so those links and consent controls remain hidden
unless a provider actually supports them. Existing demo consent and policy
links remain available. No live analytics behavior is added by #724.

Confirmed backend gaps are tracked in
[Vendra #287](https://github.com/misaf/vendra/issues/287) (constrained public
shell presentation configuration) and
[Vendra #288](https://github.com/misaf/vendra/issues/288) (persisted store
locale opt-in). The new shell accepts supported destinations and localized
label/order data; the existing Laravel adapter does not invent a wire field
for them. These separate issues do not block category, trust-seal and shared
shell parity. Policy document publication and route rendering remain in #728.

The runtime-only locale redirect uses existing locale route formats. It maps
recognized disabled locale prefixes to the store's enabled default, preserves
the existing resource path and query, and resolves translated category and
published Journal slugs through existing tenant APIs when applicable. Missing
resource translations retain the existing missing-route behavior. Unsupported
locales remain 404. Demo static exports retain their existing fallback and
restore paths. The current category/Journal language switch preserves resource
identity and supported query refinements; no URL scheme change.

Browser smoke tests capture comparable header/footer evidence across providers,
English/Persian and desktop/mobile. Existing checkout layout, keyboard focus,
announcement dismissal, consent and bag lifecycle tests remain in the required
suite. The #724 baseline removes the shell navigation provider conditions;
legacy source-only preview inputs still have an explicit compatibility adapter
and a missing live shell never obtains sample values.

## PR 2 — shared homepage

The [homepage contract](../src/storefront/catalog/home/home-contract.ts) supplies
ordered, constrained sections, localized headings, media-bearing records,
explicit collection states and newsletter/saved-item action capabilities. Both
providers render the same section components. Unknown and duplicate sections
are excluded, disabled sections are hidden, and the principal catalog shows
its empty or unavailable message. Optional failed or empty collections are
omitted independently so a catalog outage does not suppress published Journal
content or the existing newsletter capability.

Laravel uses the active category and product collections, the curated
`/api/catalog/featured-products` collection in backend rank order (including
sold-out items), and existing active Journal previews with creation metadata
when supplied. Featured products carry no implied delivery readiness. Live
occasions and weddings need authoritative content or merchandising settings.
The sample provider retains its configured preview sections and sample
interactions. Newsletter writes use the existing subscription boundary and
saved actions use the current authorized wishlist context.

[Vendra #289](https://github.com/misaf/vendra/issues/289) tracks the confirmed
homepage presentation settings gap. The provider model accepts visibility,
order and localized headings and section records carry their actual media.
Until Laravel supplies a validated configuration, its supported sections use
the shared defaults. The real staging featured endpoint returned an empty
collection in English and Persian during initial inspection; populated order
and sold-out behavior are covered by the loopback API fixture. Same-revision
Pages and Laravel deployment acceptance remains part of #717.

## PR 3 — shared catalog browsing

The [catalog contract](../src/storefront/catalog/catalog-contract.ts) carries the
normalized existing shop/category/search query, product cards, collection state,
filter and sort capabilities, and pagination scope. The homepage and catalog
share the product presentation record. The demo provider evaluates the complete
sample collection and retains cumulative Show more and its merchandising filters.
Laravel resolves the requested tenant category and sends supported stock, search,
order and page parameters to the existing public collection. A Laravel result
represents one server page, with the backend total and order preserved. It uses
previous/next page links with the existing localized route and query formats.

Shared shop controls render supported filter inputs in both the sidebar and the
mobile dialog. Unsupported occasion, readiness and delivery-date inputs
are excluded from the live capability model. Search retains row presentation,
localized title direction, identifiers, real category labels, media and prices.
Sample search terms are offered only where the provider supports them. Empty and
failed collections have distinct UI and retry behavior. Shop saved controls use
the existing current customer wishlist authorization and pending state; demo
retains its local saved list. Missing live models fail closed.

[Vendra #290](https://github.com/misaf/vendra/issues/290) adds authoritative
current-price sorting and range filtering through the product collection.
The Laravel provider reads the unfiltered highest effective price to establish
the shared slider's currency and bound, forwards inclusive minor-unit bounds
and exclusive price order to the collection, and preserves server page totals.
The existing localized shop URL fields `min`, `max`, `sort`, `stock` and `page`
round-trip in live mode, with no price constraints when the range is reset.
All live catalog reads use the effective price in the store currency, including
featured, product detail, recent and saved products. The demo provider retains
its cumulative paging, existing Toman range and merchandising filters.
Occasion, readiness and delivery-day eligibility still require authoritative
domain contracts. The curated featured collection remains a homepage concern.
Fixture conformance and responsive browser tests exercise the shared price
controls and server pagination. Real Laravel deployment verification remains
part of #290 before closure.

## PR 4 — shared product detail and purchase

The [product contract](../src/storefront/catalog/product/product-contract.ts)
extends the catalog record with a localized detail model, inventory, price and
purchase capability. The shared gallery, heading, configuration controls,
quantity/summary/save actions, feedback dialog and mobile purchase bar render
from the same presentation contract. The Demo adapter retains existing
configurable quotes, URL state, bag interactions, recent products and analytics.
An absent live product cannot select the sample provider.

Laravel uses the existing public product resource, current price, media and
active category data. Optional stock metadata is validated before showing
low-stock or available-soon status. Only a known purchasable product and price
allow ordering; quantities are bounded by the reported stock and existing bag
limit of 99. Older records with a known in-stock flag and no quantity allow a
single item for server validation. The pre-add total uses major catalog units
and is explicitly estimated. The approved offline ordering integration writes
through the same-origin private bag with the current customer identity. Its
`add: true` operation preserves existing lines. The adapter verifies the returned
customer, line identity, quantity, unit amount, currency and bag subtotal before
showing the actual line and confirmed prices in the shared dialog. An existing
line is reported as already in the bag. No success is shown on an unauthorized,
invalid or uncertain response; a retry checks the bag before writing. Pending
repeated actions are blocked, and private feedback is cleared when leaving the
visible page, switching customer context or reaching the session expiry.

Saved actions retain the authenticated wishlist boundary and pending state.
Recently viewed records remain tenant-scoped to the current storefront's BFF
and malformed browser responses cannot populate the strip. Public descriptions
and the configured inquiry contact remain available; the live product page
never imports sample care, size/add-on pricing or delivery promises.
[Vendra #291](https://github.com/misaf/vendra/issues/291) records the verified
absence of authoritative priced product-choice inputs and distinct product care
and delivery capabilities. Vendra #290 covers collection merchandising filters.

The fixture browser suite exercises stock changed after a read, unavailable and
missing-price products, explicit guest/disabled capability behavior, duplicate
requests, authorized wishlist save/remove, actual returned prices and existing bag quantities in both locales.
It forwards test writes to the actual fixture BFF with the configured HTTPS
Origin because the browser server listens on loopback; the production Origin
and customer validation remain enforced and are covered by existing BFF tests.
Responsive screenshots compare shared product and sticky controls. Live
staging reads do not constitute authenticated write acceptance; the final
same-revision deployment verification remains under #717.

## PR 5 — shared content and inquiry actions

[Content contracts](../src/storefront/content/content-contract.ts) define
Journal cards, article blocks, FAQ groups, Contact details, policy documents,
wedding content and inquiry results. Localized fixtures and public adapters
supply the same Journal listing/article presentation. Live cards and article
headers share the Home creation-date formatter, with the locale's calendar and
numbering system. The API does not expose a distinct publication timestamp.
Article and FAQ text support validated rooted or HTTP(S) links from published
rich content. Media remains subject to the existing public attachment checks;
links cannot turn arbitrary media references into attachments.

FAQ uses shared grouped questions and optional contact links, with localized
empty/retry states. Only the demo supplies its sample notice and delivery
copy. Contact adapters supply the real profile/contact links or the demo
studio/details, plus explicit form requirements. The shared action result
separates preview completion, confirmed acceptance, rejection and unavailable
operations. The public Contact route submits only to the same-origin inquiry
BFF, retaining tenant routing, locale, idempotency, throttling and the existing
204 acceptance requirement. Demo test fixtures retain their error/retry path.

Wedding and policy screens continue to support the demo using the typed
content models. The public custom-page resource exposes active localized
records but does not identify authoritative fixed policy references; the public
configuration also lacks wedding presentation and inquiry intent. The generic
inquiry operation alone does not establish those capabilities. [Vendra #292](https://github.com/misaf/vendra/issues/292) records the verified gap, coordinated
with #287 and #289. Live routes return their localized unavailable state; shell
navigation, policy and consent links remain capability-gated. No legal copy or
wedding content is inferred from arbitrary slugs, titles or demo fixtures.

Browser fixture verification covers published and inactive articles, locale
switching, media authorization, safe and rejected links, FAQ order and retry,
Contact validation and confirmed acceptance, and the directly requested
unsupported public routes. Comparable screenshots exercise both providers at
mobile and desktop sizes in English and Persian single-language deployments.
Same-revision deployment acceptance remains under #717.

Read-only acceptance against the staging Laravel tenant observed 14 active
Journal articles, three active FAQ categories, nine active FAQ entries and no
active custom pages in either locale. The local production build rendered the
Journal index and a published article, FAQ, Contact and the unavailable policy
and wedding routes with HTTP 200 and the expected English/Persian direction.
Public inquiry mutations were verified against the Laravel-shaped fixture.

## PR 6A — shared customer identity, account and saved items

The [customer contracts](../src/storefront/customer/customer-contract.ts) define
identity access, credential/action results, account capabilities and saved
cards. Sign-in, account and saved sections reuse their existing layouts and
controls. The demo retains its phone/code steps, local profile, saved items,
undo and checkout handoff. Laravel supplies email/password sign-in through the
existing private same-origin customer-session BFF, preserving the opaque
Secure/HttpOnly cookie and tenant validation. Only actual BFF acceptance
navigates to the account.

The account shell no longer serializes private email into route HTML. A scoped
identity read projects the customer ID, email and expiration; identity is
cleared on page hide and revalidated on return/expiry. Sign-out carries the
expected identity before revocation, so a stale tab cannot revoke a replacement
session. Existing no-body session checks and legacy sign-out remain compatible.
Account tabs expose supported order history and saved items, and the same
wishlist context serves catalog, product, account and saved pages. Reads and
mutation results are decoded, with unavailable products still removable by
the authenticated saved-item ID. Localized saved cards are refreshed after
server-confirmed additions; malformed and expired results do not publish
private data.

Profile edits, address/reminder management and balances are gated by actual
provider support. [Vendra #293](https://github.com/misaf/vendra/issues/293)
records the verified missing customer-scoped profile/address/reminder contracts.
Existing order history remains intact for PR 6C; cart/checkout presentation is
owned by PR 6B. No new authentication mechanisms, online-payment or wallet
functionality is introduced. #729 remains open through the subsequent sections.


The fixture suite exercises the real session BFF and Laravel-shaped store for
both single-language deployments: guest access, rejected/rate-limited and
unavailable sign-in, actual session issue and revoke, expiry, a switched
customer, authenticated wishlist save/removal, failed removal and retry, and
server-scoped existing order history. It captures the shared sign-in, account
and saved layouts in both modes, English/Persian and mobile/desktop, with live
WCAG A/AA scans. Authenticated real deployment acceptance remains under #717.

## PR 6B — shared bag, delivery review and offline checkout

The [bag contract](../src/storefront/cart/bag-contract.ts) validates scoped
snapshots for purchase, bag reads and absolute quantity changes. The
[checkout contract](../src/storefront/checkout/order-checkout/ordering-contract.ts)
validates reviewed lines, currency, totals, delivery fee, payment label and
review identity. Both storefronts use the existing bag layout, line-item and
quantity controls, summary, mobile actions, checkout layout and delivery
review. The demo retains its existing capabilities and fixture behavior.

Laravel only exposes the offline checkout action when the authenticated bag
reports bank transfer and priced lines. The server decides stock, prices,
currency, location eligibility and fees. The delivery form collects the
recipient, coordinates and optional transfer reference accepted by the current
API. Delivery cost is unknown until review. The live form does not infer a
store origin, a delivery slot, a customer address, a card message or a payment
account from sample data. Existing backend dependencies for priced options and
customer address management remain in [Vendra #291](https://github.com/misaf/vendra/issues/291)
and [Vendra #293](https://github.com/misaf/vendra/issues/293).

The existing opaque review and idempotency key remain scoped to the tenant,
backend and authenticated customer. A placement whose response is lost
retains its exact payload and key across reload; confirmed replay returns the
server receipt. Laravel alone decides whether an uncommitted review has
expired or changed. Its explicit JSON refusal codes are forwarded through the
BFF allowlist so known refusals clear the attempt and require fresh review. Order confirmation, history and tracking expansion follow
in Section C. The current minimal receipt and recovery remain available.

The ordering browser fixture uses HTTPS, the actual session/ordering BFF and
a Laravel-shaped service to exercise authenticated quantity changes, changed
prices, unavailable stock, invalid location, changed fee and expired review, removal, gateway capability,
guest and expired session access, and lost placement response recovery in English and Persian single-language
storefronts. Comparative bag and checkout screenshots cover both providers
at mobile and desktop widths. Actual authenticated deployment acceptance
remains under #717.

## PR 6C — shared confirmation, order history and tracking

The [order contracts](../src/storefront/orders/order-contract.ts) define
validated customer-scoped order history and detail and shared order
presentation records. Both providers reuse the checkout confirmation, account
order cards and tracking layout, progress, details and summary components.
The live receipt uses the confirmed checkout response and links to the
authorized detail only when the history capability is enabled. The existing
scoped opaque checkout attempt and exact replay remain intact.

The private order BFF preserves the existing tenant and customer authorization,
pagination and locale behavior, and projects the authenticated customer ID
with safe order fields. The browser validates the scope, session expiry,
expected numeric order ID, amounts, dates and distinct lines before rendering.
Visibility, page history and customer identity changes clear private results.
The existing demo order-number URLs and live numeric `track/?order=` links
are retained.

Laravel exposes pending, confirmed, completed and cancelled order states.
Live tracking presents only these authoritative states, with an unavailable
status for unknown values. A scheduled date appears only when supplied.
The demo retains its existing detailed fixture milestones and actions. Live
guest lookup, delivery photos, recipient/payment details and repeat-order
actions remain unavailable under the current API and authorization contract.

Fixture tests use the authenticated HTTPS BFF and observe the actual private
order collection/detail responses. Both providers exercise their shared
confirmation, history and tracking layouts in English and Persian at phone
and desktop widths. Actual authenticated deployment parity is tracked under
#717.
