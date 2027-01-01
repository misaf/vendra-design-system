# Vendra UI

Choose a home by ownership before adding a component:

| Owner | Location |
| --- | --- |
| Reusable design system | `src/design-system/components/<Name>/` |
| UI shared by storefront routes | `src/storefront/shell/components/` |
| Business controls | The owning feature's `components/` directory |

Delivery owns [DeliverySlotPicker](../src/storefront/delivery/components/DeliverySlotPicker/README.md), for example. The bag supplies available slots and callbacks. Keep business logic in the owning feature and use [the import boundaries](STOREFRONT.md#import-boundaries) to decide what a component can import.

## Component README terminology

Atomic Design terms describe composition. Use the same ownership rules for every role.

| Term | Example |
| --- | --- |
| Atom | A control such as [Button](../src/design-system/components/Button/README.md). |
| Molecule | A group for one purpose such as [StorefrontPageHeading](../src/storefront/shell/components/StorefrontPageHeading/README.md). |
| Organism | A complete section such as [StorefrontHeader](../src/storefront/shell/components/StorefrontHeader/README.md). |
| Template | A layout with defined slots such as [StorefrontCheckoutLayout](../src/storefront/checkout/order-checkout/components/StorefrontCheckoutLayout/README.md). |

## Working with components

1. Scaffold reusable controls with `npm run new:component -- Name`. Keep the typed implementation, optional native styles, fixture, spec, and README beside the component.
2. Import the control directly. The gallery uses `src/design-system/index.js`. `VendraProvider` supplies locale and navigation.
3. Load the compiled [Tailwind entry](../src/app/_styles/tailwind.css) and [storefront.css](../src/design-system/storefront.css) for component defaults, native styles and tokens. The partial [styles.css](../src/design-system/styles.css) serves [thumbnail tooling](../thumbnail.html). Follow the [layer order](../README.md#overriding-the-styles).
4. Edit tenant JSON under [`src/design-system/tokens/tenants/`](../src/design-system/tokens/tenants/) and run `npm run generate`.
5. Run `npm run dev:gallery` and open `/guidelines/ui-gallery.html`. Check Clay and Fern in English and Persian.

## Component modernization audit

The inventory below is the baseline for [#730](https://github.com/misaf/vendra-design-system/issues/730)
and [#733](https://github.com/misaf/vendra-design-system/issues/733), reviewed at master
`b28ee0df`. There are 72 component directories, all with `.jsx` implementations and
separate `.d.ts` declarations. All have a caller and fixture/spec coverage (ChoiceTile is
exercised in ChoiceGroup). The decisions are proposed migration targets. Current imports,
CSS, props and behavior remain supported until the corresponding family is approved and migrated.

### Inventory and ownership

**Keep** means retain the reusable public API. **Simplify** means retain the useful visual or
interaction contract while reducing duplicate declarations, wrapper logic or style rules where
proved safe. **Move** means the owning feature should own the business-specific presentation and
its copy; migrate all consumers and associated fixtures in the same section. No component is
currently proved unused. Direct primitive usage is appropriate at call sites that need no Vendra
visual API; this audit identifies no wholesale replacement or deletion. React Aria ownership is
recorded alongside the decision. For components using native DOM, that remains the default.

| Component | Decision and reason | Interaction / migration dependency |
| --- | --- | --- |
| Accordion | Keep — disclosure rows and grouped visual treatment | React Aria Disclosure/DisclosureGroup, Icon |
| AddressCard | Move — customer address labels and edit/delete/default actions | Customer account; Badge, Button, IconButton |
| Alert | Keep — generic persistent feedback and tone | Native role/announcement, IconButton dismissal |
| AnnouncementBar | Keep — dismissible inverse banner with supplied content | Native structure, IconButton; shell owns merchant content |
| ArchFrame | Keep — signature image shape and motion | Picture; preserve crop and reduced motion |
| Badge | Simplify — static status-label variants | Native span, token utilities |
| BlogCard | Move — Journal metadata, excerpt and article link | Content/Journal; React Aria Link/Button, Picture |
| BottomTabBar | Keep — responsive navigation and safe-area layout | React Aria Link/Button, Icon; shell selects destinations |
| Breadcrumb | Simplify — useful breadcrumb styling on existing primitives | React Aria Breadcrumbs/Breadcrumb/Link; preserve current page |
| Button | Keep — action/link variants, pending and icon behavior | React Aria Button/Link, Spinner, Icon, merged refs; pilot |
| Card | Simplify — generic surface and variants | Native element, consumer style/className |
| Carousel | Keep — responsive scroll-snap navigation | Native scrolling, IconButton; retain RTL measurement |
| CategoryCard | Move — catalog category tile with product taxonomy data | Catalog; React Aria Link/Button, Picture |
| Checkbox | Keep — Vendra square control and shared field errors | React Aria Checkbox, Field, Icon |
| Chip | Simplify — selection surface | React Aria ToggleButton; preserve selected semantics |
| ChoiceGroup | Keep — labelled grid radio semantics | React Aria RadioGroup/I18nProvider, Field |
| ChoiceTile | Keep — reusable labelled/disabled radio tile | React Aria Radio within ChoiceGroup; delivery supplies availability |
| CodeInput | Move — verification code length and sign-in conventions | Customer identity; Input, one accessible input |
| DatePicker | Keep — Jalali/Gregorian control with shared field UI | React Aria Calendar/DatePicker/segments/toggle group, Select, Field; calendar and focus tests |
| DetailList | Simplify — generic label/value rows | Native list/description semantics, Icon |
| Dialog | Keep — themed modal, close and heading structure | React Aria Dialog/Modal/ModalOverlay, IconButton; portal density, focus restoration |
| EmptyState | Keep — generic empty/error presentation with supplied text/actions | Native heading, Icon; feature selects outcome and localized message |
| ErrorBoundary | Keep — reusable render-failure containment and fallback | React error boundary, Alert/Button; callers supply safe localized error/retry |
| ErrorSummary | Keep — form-level errors linked to fields | Native links/focus, Alert; preserve validation order |
| Field | Keep — shared form label, hint, validation and control layout | Native label/ARIA association; Input, Select, Checkbox, RadioGroup, ChoiceGroup, DatePicker |
| FilterBar | Move — catalog active filters, clearing and filter tracking | Catalog/shop; React Aria Button, Button/Icon; analytics event stays feature-owned |
| Gallery | Keep — photo carousel and active slide controls | React Aria Button, Picture, native snap and RTL |
| Icon | Keep — canonical shared glyph API | Bundled Lucide masks, accessible/decorative labels, directional mirroring |
| IconButton | Keep — labelled actions/links, count, inverse and active variants | React Aria Button/Link, Icon, refs/title; pilot |
| Input | Keep — labelled field with adornments and multiline | React Aria TextField/Input/TextArea/Label, Field shared CSS |
| LanguageSwitch | Move — storefront locale selection and language availability | Shell; React Aria ToggleButton; configured locale contract and RTL |
| Lightbox | Keep — generic media dialog and navigation | React Aria Dialog/Modal/Button, Picture and IconButton; preserve focus and gestures |
| LineItem | Move — editable purchased/cart line and amount display | Cart; React Aria Button, Price, Picture, QuantityInput; orders retain their own read-only snapshot |
| LiveRegion | Keep — generic persistent announcement mechanism | Native live region; caller owns timing and message |
| LoadMore | Simplify — generic progress and incremental paging UI | Button; feature owns authoritative paging |
| LocationPicker | Move — delivery pin and location confirmation | Delivery; native/Leaflet interactions and keyboard, Button/Icon; no address policy in shared map |
| MenuList | Simplify — styled navigation list | Native navigation, NavLink children; preserve heading/label |
| Meter | Keep — generic formatted progress semantics | Native role/value text, locale formatting |
| NavLink | Keep — link/action with current state | React Aria Link/Button, Icon; preserve router behavior |
| OfflineNotice | Keep — reusable connection status banner | Native connectivity events and live announcement, Icon; no business or provider rules |
| OrderSummary | Move — order lines, currency amounts and totals | Pricing/order presentation; React Aria Link, ArchFrame, Price; use accepted amounts |
| OrderTimeline | Move — order progress and cancellation state | Orders/tracking; native ordered list, Icon; status mapping owned by orders |
| Pagination | Keep — generic page controls | React Aria Link/Button, Icon; preserve labels, current page, link semantics |
| PaymentCard | Move — offline transfer fields and copy confirmation | Checkout; Button, clipboard, localized digits; authoritative payment details |
| PaymentStatus | Move — payment workflow states and redirects | Checkout; Button, DetailList, EmptyState, Spinner; existing behavior only, deferred online-payment issues outside scope |
| PhoneInput | Simplify — thin but useful phone input defaults | Input; preserve keyboard, autocomplete, direction and existing constraints |
| Picture | Keep — generic image loading, sizing and missing media | Native image, generic placeholder; caller owns source/alt and failure state |
| PlacesMap | Keep — generic map for supplied points | Leaflet and validated geometry; native CSS for attribution/layers, feature supplies places |
| Price | Keep — display of already formatted amounts and reductions | Native text and accessible previous/current amount; calculation remains pricing-owned |
| ProductCard | Move — product state, badges, saved action and localized catalog text | Catalog; React Aria Button/Link, Picture, Price, StockStatus, IconButton; shared callers incl. saved/Journal |
| PromoCodeField | Move — applying/removing a commerce discount | Checkout/pricing; Input, Button, Icon; feature validates discount result |
| QuantityInput | Keep — general numeric step control with bounds supplied | React Aria NumberField/Group/Input/Button/I18nProvider; no inventory logic |
| Radio | Simplify — Vendra-styled React Aria Radio | React Aria Radio, RadioGroup styles and focus |
| RadioGroup | Keep — field wrapper and locale-aware radio group | React Aria RadioGroup/I18nProvider, Field |
| RangeSlider | Keep — styled single-purpose range control with thumb labels | React Aria Slider/Thumb/Track; preserve locale, bounds, keyboard; catalog supplies legal ranges |
| ReminderRow | Move — occasion reminder actions and wording | Customer account; Badge, IconButton, Button, Switch |
| ResendCode | Move — verification retry countdown and event | Customer identity; Button; preserve timer and accessible announcements |
| SearchField | Keep — reusable labelled search input and clear action | React Aria SearchField/Input/Label/Button, Field |
| SectionHeader | Keep — generic heading/action layout and optional navigation | Native heading, IconButton; callers own labels/content |
| Select | Keep — branded field and popup selection | React Aria Select/ListBox/Popover/Button/I18nProvider, Field; portal and keyboard |
| Skeleton | Simplify — generic loading shape with motion token | Native aria-hidden, reduced motion; caller owns aria-busy and data loading |
| SkipLink | Simplify — accessible native navigation to content | Native anchor and focus styles; shell supplies localized label |
| Spinner | Simplify — indeterminate status and decorative form | Native status/aria-hidden, CSS animation and reduced motion |
| Stepper | Keep — generic step navigation based on supplied steps | React Aria Button, native ordered list; shell provides localized step labels/caption |
| StockStatus | Move — product availability states and stock wording | Catalog; Icon, date/number locale formatting, validated stock model; preserve all consumers |
| Switch | Simplify — styled React Aria Switch | React Aria Switch; preserve checked/controlled behavior |
| Tabs | Keep — themed tab layout and RTL interaction | React Aria Tabs/TabList/Tab/TabPanel/I18nProvider; controlled state and panel focus |
| Toast | Keep — shared transient notification appearance | React Aria Toast/Content/Button; generic messages, dismiss/action |
| ToastRegion | Keep — accessible queue and region | React Aria ToastQueue/ToastRegion, Toast; preserve F6 navigation and region lifetime |
| Tooltip | Simplify — themed tooltip on accessible interaction primitives | React Aria TooltipTrigger/Tooltip/Focusable; preserve focus/hover timing |
| TrustSeal | Move — merchant trust seal kinds and labels | Shell; native link/media, validated tenant seal records; no fabricated marks |
| VendraProvider | Keep — shared locale/router/theme-density context composition | React Aria I18nProvider/RouterProvider, existing contexts; keep tenant business config outside |

For moved components, decide the feature's stable import surface first. Keep reusable generic
parts in their existing owners when they already satisfy the contract. Move business wording,
styles, specs and fixtures with the feature and update the gallery references, message types,
component inventory and tests. The storefront keeps the same UI across demo and Laravel.
PaymentStatus is an existing checkout component with demo behavior; ownership assessment does
not authorize any change to online-payment capabilities or workflows.

### Type and styling audit

- **Types.** The current strict root TypeScript project checks `.ts`, `.tsx` and declaration
  files; `checkJs` is disabled. `ButtonDOMProps` manually enumerates DOM props used by Button,
  IconButton and Chip. Chip imports the type from Button and must continue to resolve during the
  pilot. In the pilot compose React Aria public Button/Link types with explicit Vendra
  additions, preserving existing common DOM/ARIA props, event semantics and typed refs for action
  and anchor elements. Preserve explicit variant enums, consumer `className` and `style`, and
  the distinction between navigation and submit/action props. Remove a `.d.ts` only when its
  implementation owns the corresponding types and all runtime/type imports resolve. Type errors
  for unknown variants and valid combinations belong in `tests/fixtures/component-types.tsx`.
- **React Aria.** Button's existing pending implementation blocks pointer, keyboard, implicit
  form submission and delayed clicks, retains focus and avoids broken status announcements after
  unmount; preserve these tested semantics. IconButton's accessible label, native title, active
  state, count badge (including Persian numerals), inverse focus ring and touch target are pilot
  contracts. The current IconButton link branch ignores its `disabled` prop; its test covers
  a disabled button only. Resolve the intended disabled-link contract explicitly in the pilot
  approval, with a regression case for keyboard/pointer activation. Use React Aria data attributes
  for interaction styles, with explicit Vendra pending
  state where needed. Native controls and native CSS remain appropriate when equivalent.
- **Icons and placeholders.** `Icon/icon-svgs.js` is the canonical bundled Lucide source. CSS
  masks inherit color, accessible labels are optional, and the directional list controls RTL
  mirroring. Preserve brand media and specialist assets (including map assets); keep size scaling,
  fallback and accessible naming. Picture, Skeleton, Spinner, Alert and EmptyState are generic
  visual building blocks. The owning feature selects error/empty/loading/disabled/unsupported
  content, and provides data-derived image URLs, alt text and labels. Form placeholders never
  substitute for labels.
- **Tailwind.** `src/app/_styles/tailwind.css` uses 4.3.5 theme and utilities imports with
  `prefix(tw)` and `source(none)`, omits Preflight and scans app/storefront JS/JSX/TSX; it excludes
  `.ts` and design-system source. Extend the explicit scan for literal TS/TSX variant strings
  and shared components as part of the pilot. Existing `@theme inline` aliases resolve runtime
  tenant variables, rather than copying palette values. Reuse this mapping, including current
  768/1024/1440 breakpoints, logical spacing, focus and motion tokens. Semantic aliases that are
  absent can be added only for existing tokens used by the pilot. Preserve Clay/Fern, density
  scaling, Persian typography and the `vendra` cascade order including unlayered consumer CSS.
- **CSS.** There are 70 source files importing `utils/cx.js` at this revision. Retire callers in
  their own migrations. Button and IconButton CSS includes native hover media, `any-pointer:
  coarse` touch sizing, active/disabled/pending state, inverse focus and count geometry. Existing
  `.ag-btn` / `.ag-iconbtn` hooks are used by storefront CSS (`headings.css`, `page-layouts.css`,
  catalog product and shell carousel CSS), Spinner, ProductCard and browser selectors. Keep root
  and child hooks until affected consumers have been migrated or verified; test overrides in
  both contexts. Keep justified animation, complex selectors and third-party CSS colocated;
  dynamic values may use validated CSS variables or inline styles. No CSS Modules, additional
  general class helper, direct clsx/CVA/Sass, Preflight change, or new icon library is proposed.
- **Themes and distribution.** Generated theme schemas, tenant specs, semantic aliases, defaults,
  contrast checks, focus/density and logical RTL rules stay authoritative. The existing
  `tests/tenants.test.mjs`, theme type fixture and gallery Contrast/Theme builder checks cover
  these conventions. Components use one
  implementation for all themes and providers. The design system remains internal; preserve
  public exports and boundaries so future extraction is feasible if there is another consumer.

### Compatibility experiments (Section A)

The tests used the repository's pinned Tailwind CSS/PostCSS 4.3.5, React Aria Components 1.23.0,
TypeScript compiler and Rolldown. Candidate packages were installed at exact versions in temporary
outside-repository directories; the application dependency manifest and lockfile are unmodified.

1. Generated utilities with the current stylesheet and a disposable `.ts` source under
   `src/design-system/components`. The existing source configuration did not generate the
   unique `tw:data-[pressed]:px-4` probe. Adding
   `@source "../../design-system/components/**/*.{js,jsx,ts,tsx}";` generated all tested
   classes, including responsive `tw:md:px-6`, state `tw:data-[pressed]:px-4`, arbitrary
   `tw:h-[var(--control-h-lg)]`, logical `tw:ps-4h` and reduced-motion variants. Semantic
   `tw:rounded-control`, `tw:px-4h` and `tw:bg-sunken` emitted the corresponding existing
   `--radius-control`, `--space-4h` and `--surface-sunken` variables. Unoptimized CSS for this
   isolated experiment was 22,589 bytes before and 23,181 with the probe. This is a source
   discovery measurement; actual production CSS and JS sizes must be measured in the pilot.
2. Tailwind Variants **4.2.2** default merging recognized `tw:` state/responsive prefixes but
   retained both `tw:rounded-control` and `tw:rounded-pill` for an override. The supported
   `tailwind-variants/config` `createTV` entry with `twMergeConfig` below resolved the conflict,
   including font sizing and text color as separate groups, and preserved caller-owned classes.
   Compound variants, slots, className override, arbitrary height, responsive and pressed-state
   merging all passed. Strict TypeScript accepted legal variants and rejected an unknown one.
   The config is a compatibility example, not a component API or complete token map.

   ```ts
   import {createTV} from 'tailwind-variants/config';

   const tv = createTV({
     twMergeConfig: {
       prefix: 'tw',
       extend: {
         theme: {
           text: ['2xs', 'md'],
           radius: ['control', 'pill', 'xs'],
           spacing: ['tap', '4h', '5h', 'gutter']
         }
       }
     }
   });

   const button = tv({
     base: 'tw:px-2 tw:rounded-control tw:text-md tw:text-body tw:bg-accent',
     variants: {size: {sm: 'tw:gap-2', lg: 'tw:gap-4'}},
     defaultVariants: {size: 'sm'}
   });
   // Override keeps one radius, size and color, and independent non-conflicting utilities.
   button({size: 'lg', className: 'tw:rounded-pill tw:text-2xs tw:text-secondary'});
   ```

3. Tailwind Variants **3.3.1** with Tailwind Merge **3.7.3** produced the same configured
   runtime merge and slot results, but its published `TWMergeConfig` type rejected literal
   `prefix` in strict TypeScript. The v4 release exposes the typed custom configuration API.
   No React Aria Tailwind plugin was necessary for the tested native data attribute variants.
4. Minified/gzipped Rolldown probe measuring a small exported variant factory including its
   actual dependency code (bytes, not a route budget):

   | Candidate | Gzip bytes |
   | --- | ---: |
   | 4.2.2 default | 16,948 |
   | 4.2.2 configured | 26,878 |
   | 4.2.2 lite | 5,660 |
   | 3.3.1 configured with Tailwind Merge 3.7.3 | 12,760 |

   The existing baseline passed at 39.6 KiB for the whole library (43.5 KiB limit), largest
   individual export 12.3 KiB (15 KiB limit). Even the smaller configured probe would use
   most of a component's existing allowance. The `lite` entry is smaller but retains both
   `tw:px-2` and `tw:px-5` as well as both conflicting radius classes; it cannot by itself
   meet the required class override behavior. **The pilot must resolve this measured cost**
   while preserving override behavior. 4.2.2 is the type-compatible candidate, not an approved
   production pin. Evaluate the package's smaller supported entry points and a bounded shared
   merger strategy against equivalent conflict, type, tree-shaking and actual route/component
   budget tests. If compliant integration is infeasible, report concrete results for a separate
   maintainer decision before changing a budget or dependency policy. Do not exclude the
   dependency from measurement or weaken existing checks just to pass the pilot.

### Tooling and rollout

The audit-only section does not alter runtime code, tokens, generated assets, tests or dependencies.
The next section migrates Button and IconButton together in one PR, subject to approval. Update
these consumers as needed in the same bounded migration:

| Consumer | Required compatibility work |
| --- | --- |
| `src/design-system/index.js`, direct imports, fixture `design-system.js`, declaration imports | Resolve the new `.tsx` exports/types and preserve ref/prop contracts; avoid duplicate declarations and entry points. |
| `tools/new-component.mjs`, `tests/component-scaffolding.test.mjs`, component READMEs and `CONTRIBUTING.md` | Scaffold native TypeScript and approved token utilities once proven; preserve gallery, colocated fixtures/specs and bilingual messages. |
| `tests/components.test.mjs`, `tests/design-system.test.mjs`, `tests/fixtures/component-types.tsx` | Inventory both JS and TS during transition; preserve caller, unique implementation, SSR markup, fixture/spec, and strict type assertions. |
| `src/app/_styles/tailwind.css`, `tools/next/fixture-styles.mjs`, `tools/next/prepare-fixtures.mjs` | Use one compiled prefixed utility source for Next server, export and standalone fixture runtime. Confirm design-system gallery pages that load raw shared CSS also receive the needed compiled styles. |
| `src/design-system/storefront.css`, `styles.css`, `components/index.css`, `thumbnail.html` | Audit legacy component CSS imports and thumbnail's partial stylesheet. Thumbnail presently uses token/brand visuals; retain those and verify any migrated component in partial consumers before removing CSS. |
| `e2e/design-system/{refs,attributes,package,ui-gallery}.spec.mjs`, component specs, device/storefront selectors, `tests/assets.test.mjs` | Preserve legacy CSS hooks until consumers migrate; prefer semantic locators where behavior is being tested. Exercise hover/pressed/focus/loading/disabled, native link cancellation and submit recovery, external class/style overrides and mobile touch targets. |
| `tests/size.test.mjs`, production browser performance/visual tests | Keep dependency and tree-shaking accounting, prove tested server and Pages static output and measure CSS/JS and route impact. Review screenshot changes against the existing baselines. |

After the pilot is accepted, group migrations into independently approved families. Field and
choice controls (including DatePicker) share types and styles; navigation/overlays share
React Aria and focus dependencies; display/placeholders/icons share token and asset rules;
feature-owned controls move with their callers. Split those families further where their
interactions or ownership require focused review. Each component's ownership, types, style
and associated coverage are migrated together. Keep the existing provider boundaries,
locale opt-in, RTL, public URLs and offline commerce contracts. No backend changes are needed.

Before each family PR, check existing consumers, identify its precise scope and run the existing
checks. Add behavioral assertions for the contracts being changed. For the pilot retain
`npm run check`, `npm test`, `npm run test:e2e` (or relevant component/fixture plus full required
CI), server build and demo export smoke; serialize builds that share output. Use gallery and
responsive visual/axe tests across Clay/Fern, English/Persian LTR/RTL, pointer/keyboard and
mobile/desktop; include tenant schema, contrast and focus visibility, disabled/pending recovery,
consumer overrides and native CSS exceptions. The complete migration closes #730 and #733 only
after their respective acceptance criteria, including theme/asset and ownership decisions, are
verified. Later styling and ownership work must continue to follow the same contracts.


### Section B — Button and IconButton pilot

Button and IconButton now own native strict TypeScript implementations. Their public variant
names and types are inferred from colocated Tailwind Variants definitions; their React Aria
state, focus, refs and pending behavior remain functional. Existing `ag-*` hooks are kept for
contextual CSS and existing consumers. IconButton's disabled navigation is unavailable through
both pointer and keyboard activation.

Use the pinned `tailwind-variants/lite` entry (3.0.0) by default for reusable components with typed
variants.
The 3.7.3 Tailwind Merge package is a declaration-only development peer of that release.
The runtime uses Tailwind's own cascade for overrides. Apply `tw:component:` to default utility
classes inside reusable implementations, and ordinary `tw:` classes at call sites. In the
reference stylesheet the existing Tailwind `utilities` layer retains its priority relative
to `vendra` layers. Within it, `component` utilities sit in the nested `defaults` layer, below
ordinary caller utilities. The native base and storefront shell anchor rules exclude only Button/IconButton link
hooks so these two components own their token-based link appearance. Other anchor styles retain
their existing cascade. The latter therefore win even if their utility declaration is
compiled earlier. Scoped native CSS keeps precedence for existing contextual overrides and
interaction-specific exceptions. Unlayered consumer CSS and inline styles retain their normal
precedence. Default conflicts within one component should be avoided by selecting mutually
exclusive variant values. Use ordinary static utilities for simple components with no variants.
Typed static utility definitions are also appropriate when a measured variant runtime cost
would exceed an existing component bundle budget. Document the measurement and component
exception in this guidance, preserve the public variant types and caller override contract,
and keep the existing size checks and limits. Chip and Badge follow this exception; the
standalone component budget is 1,024 bytes gzipped.

`control-hover` and `control-pressed` use the existing hover media policy and React Aria/Vendra
state attributes; they exclude disabled and pending controls. Keep the actual disabled and pending
interaction logic independent of styling. Button and IconButton keep token-based native CSS for
transitions, focus outline, coarse-pointer touch targets and scaled badge geometry. The fixture
preparation compiles and supplies the same utility stylesheet to standalone gallery/fixture
pages that load shared component CSS. Thumbnail branding still uses its existing token assets.

The pilot compared these dependency strategies using the unchanged size limits and actual
retained library imports. A configured runtime merger with the 3.0.0 lite entry and a compact
3.7.3 Tailwind Merge config measured 45.6 KiB for the library and 18.3 KiB for its largest export
(above the limits of 43.5 and 15 KiB). Lite variants and lower-priority CSS defaults avoid that
added runtime merger while providing tested responsive, state, arbitrary-value and semantic-token
class overrides. The library measures 42.3 KiB and its largest export 14.7 KiB; the existing
budget measures the full retained dependency and tree-shaking checks remain in force. The optimized fixture utility sheet grew from 17,719 to 22,747 bytes (3,705 to 4,355 gzip bytes), including the newly scanned component and fixture utilities. Existing component CSS shrinks as superseded rules are removed.

New scaffolds use native `.tsx` and optional `.ts` messages, with component-default utilities
and colocated optional CSS, fixture, spec and README. Legacy components continue to work until
their individual migrations. Do not introduce the full merger entry, duplicate token sources,
provider-dependent styling, or a new general composition helper. The import and size guards
cover the approved lightweight runtime entry and reject the unapproved runtime styling packages.

### Section C1 — Text and form fields

Field, Input, SearchField and PhoneInput now own native TypeScript contracts. Input and
SearchField reuse React Aria's value/change contracts and share static text-field defaults
from `Field/field-styles.ts`. PhoneInput continues to wrap Input with telephone attributes
and the existing normalization utilities. Keep `ag-field`, `ag-input`, label and message
hooks for contextual storefront CSS. Legacy form controls still use the corresponding
rules in Field.css. The `--utilities` hooks scope the legacy declarations so Tailwind
component defaults and ordinary caller utilities resolve through the established cascade.
Native CSS still handles shared shell focus, hover, error, disabled, transitions, forced
colors, inherited text-control typography and browser-specific search behavior.

The form-field slice retains the existing lightweight runtime and size budgets. Static
class strings avoid a second variant runtime for controls without public visual variants.

### Section C2 — Checkbox and radio selection controls

Checkbox, Radio and RadioGroup now own native TypeScript contracts and reuse React Aria
selection and change types. The static shared `Checkbox/check-styles.ts` defaults describe
label layout, scaled selection-mark geometry and token-based borders. RadioGroup uses the
existing Field layout and label utilities. Existing `ag-check`, `ag-radios` and related hooks
remain available to contextual consumers. Native CSS retains selection, hover, focus,
forced-color indicators, touch-target and TV-density rules, and the hidden native input.
The group still owns its locale, form value, validation and keyboard interaction through
React Aria, including the fieldset/legend and unwrapped group paths.

### Section C3 — Choice tiles

ChoiceGroup and ChoiceTile now own native TypeScript contracts, sharing the C2 group
and radio prop types and C1 field layout. ChoiceGroup keeps dynamic grid columns and
minimum tile widths as runtime style values. ChoiceTile uses typed `sm` and `md` slots
from the pinned lightweight Tailwind Variants entry; the size controls both the tile
and its label with mutually exclusive default utilities. Retain `ag-choices`,
`ag-choice` and related hooks for existing product and delivery contextual CSS.
Native CSS preserves hover, disabled, selected, validation, focus, reduced-motion and
forced-color behavior. React Aria continues to own the group selection, locale, form
and keyboard interactions.

### Section C4 — Switch

Switch uses native TypeScript and the React Aria boolean selection contract. Static component
utilities own the default layout, typography and track/thumb appearance; the native CSS retains
scaled travel and geometry, TV targets, disabled/focus states, transitions and forced colors.
The public native input ref, form attributes and contextual hooks remain supported. No variant
runtime is needed for this control; the existing small-export budget continues to apply.

### Section C5 — Select

Select uses native TypeScript with the existing string option/value contract and React Aria's
selection, focus and form behavior. It shares the field root, label and input-shell default
utilities with text fields. Static utilities style the trigger, value, portal and options; native
CSS preserves the measured popup constraints, focus, selection, empty-value line, forced colors
and DatePicker's narrow-column override. The popup inherits the provider density, and the public
button ref, external field messages and existing `ag-select` hooks remain supported.

### Section C6 — DatePicker

DatePicker owns its strict native TypeScript date/recurrence contracts and typed calendar draft.
React Aria retains the segment editing, calendar navigation and focus behavior; shared field
styles and Select remain the controls for standard and yearly dates. Static default utilities
cover shared field and popup appearance. Native CSS retains calendar-specific layout, scaled
calendar and segment geometry, interaction states, touch and forced-color rules. Preserve the existing ISO and recurring values,
locale preferences, fieldset ref, message ids and equivalent-date announcement.

### Section D1 — ResendCode ownership

The verification resend countdown belongs to customer sign-in, its only storefront caller. Its
feature-owned native TypeScript implementation retains wall-clock timing, keyboard activation,
locale/provider wording, accessible announcements and the `code_resent` event. Static semantic
utilities own the layout and countdown typography; the existing DOM hooks and provider override
contract remain supported. The feature fixture exercises refs, attributes and behavior, and the
hydration fixture explicitly retains the moved component alongside the reusable UI samples.
The shared component budget continues to measure only the reusable exports, and storefront route
budgets continue to account for the actual sign-in UI.

### Section C7 — QuantityInput

QuantityInput retains the public numeric `QuantityStepperProps` contract, deriving value and
change types from React Aria NumberField and size variants from Tailwind Variants. Semantic
component utilities own the default layout, borders and typography. Native CSS retains
the transparent root box, scaled button geometry, adaptive number input sizing, focus,
disabled/hover states and coarse-pointer and TV density rules. Product and bag callers supply authoritative bounds.

### Section C8 — RangeSlider

RangeSlider retains its numeric tuple and single-value public contract in native TypeScript,
using React Aria Slider types. Static semantic utilities cover layout and value typography.
Native CSS retains the aligned rail/fill geometry, thumb gradients and density-sized targets,
focus, dragging and forced-color rules. The component owns step separation, formatted
accessible values and external label references; shop callers supply the bounds and callbacks.

### Section D2 — FilterBar ownership

The active filter row belongs to catalog/shop, its only storefront caller. Its native
TypeScript implementation owns removal and clearing, focus recovery, localized accessible
names and the existing filter analytics events. Static component utilities cover the flex
layout and remove icon; the shared selected Chip classes remain until the coordinated Chip
migration. An internal ActionChip in the shared Chip module keeps React Aria press handling
inside the design system and reuses the same filled presentation. The provider message override
contract remains supported. Gallery and provider
fixtures import the shop component directly, and SSR and hydration samples retain coverage
without adding it back to the reusable library.

### Section C9 — Chip

Chip and the internal ActionChip use native TypeScript and one shared typed class definition. Static utilities keep the single binary state within the
standalone small-component bundle budget. Chip retains controlled selection through React Aria ToggleButton; ActionChip
uses React Aria Button for removable filters. Semantic component utilities cover geometry,
typography and selection colors. Native CSS retains React Aria hover and disabled states,
focus, transitions, forced colors and coarse-pointer targets. The existing contextual hooks,
public ChipProps contract and consumer overrides remain supported.

### Section C10 — Badge

Badge retains its native span and all seven public tones in native TypeScript. Static
semantic utilities cover geometry, type and color, with a typed tone map that stays within
the standalone small-component budget. Bundling the pinned lite `tv` export alone with
Rolldown's ES minification and gzip measurement retained 2,342 bytes, above the 1,024-byte
standalone budget. Badge uses the documented budget-driven exception. Native CSS retains
Persian typography and forced-color outlines. Existing tone hooks and caller class, style, ref
and DOM attribute contracts remain supported; storefront consumers supply their own status labels
and tones.

### Section C11 — Card

Card retains its native div, three surface variants and dynamic padding contract in native
TypeScript using typed static semantic utilities under the documented standalone 1,024-byte
budget exception. AddressCard shares the default surface classes while retaining its own
layout and feature-specific presentation. The static Motion and RTL gallery pages use the
same semantic default utilities. Native print CSS retains `break-inside: avoid`; existing
contextual hooks, style/class overrides, refs and DOM attributes remain supported.

### Section C12 — DetailList

DetailList retains native description-list semantics and its typed public row and DOM
contracts. Static semantic utilities cover layout, spacing, typography, and long-value
wrapping. Existing hooks and caller overrides are retained. Native CSS aligns value rows
with decorative icons through logical indentation and keeps lists together when printing.
Null and false rows are omitted; callers continue to supply authoritative localized labels
and values, including payment, delivery, tracking and contact details.

### Section C13 — Skeleton

Skeleton retains all five public loading shapes and dynamic dimensions in native TypeScript.
Static typed utility classes cover geometry, token-based surfaces and text/card layout within
the documented standalone component-budget exception. Native CSS retains the shimmer
keyframes, RTL animation direction, reduced motion and forced-color outlines. The root element
and aria-hidden behavior, ref, DOM attributes, and class/style overrides remain supported;
storefront loading wrappers continue to own their busy state and localized loading text.

### Section C14 — Spinner

Spinner retains its native TypeScript span contract, localized polite status announcement
and decorative mode, with native TypeScript messages checked against `ComponentMessages`.
Static semantic utilities cover ring and wrapper geometry, current-color border, logical open
edge and alignment. Native CSS retains animation, reduced-motion timing and forced-color
CanvasText/ButtonText treatment. Dynamic size, ref and DOM forwarding and caller class/style
overrides remain supported. Button and PaymentStatus continue to own their pending behavior.


### Section D3 — LanguageSwitch ownership

LanguageSwitch belongs to the storefront shell, which supplies the configured locale options
and navigation. Its native TypeScript contract preserves controlled selections, localized group
names, provider overrides, DOM attributes and refs. An internal shared React Aria toggle primitive
keeps pressed and keyboard behavior inside the design system. Static semantic utilities cover
layout, colors, focus, coarse pointer targets, TV density and forced colors. The shell still
controls whether language switching is offered; existing locale routes and analytics remain
unchanged. Gallery, provider, ref and hydration fixtures import the shell component directly.


### Section C15 — MenuList

MenuList retains its native navigation landmark and list semantics in TypeScript. Static
semantic utilities cover list resets, vertical layout and title spacing. Native CSS retains
contextual inverse colors, including the selected NavLink and muted title. The public title,
label precedence, child wrapping, ref, DOM attributes and caller class/style contracts remain
supported. StorefrontMenu continues to supply its localized navigation label and links.


### Section C16 — NavLink

NavLink retains all three public navigation variants and React Aria Link/Button semantics in
native TypeScript, including current page, callback, ref and attribute contracts. Static typed
semantic utilities cover layout, typography, spacing and chevron color. The lite variant
implementation measured 43.6 KB aggregate against the existing 43.5 KB limit, so NavLink uses
the documented budget-driven static class exception. Native CSS retains shorthand resets,
scaled menu height/divider, shared-anchor color and decoration overrides, hover and current
color precedence (including inverse MenuList),
focus and transitions. The storefront shell still supplies localized labels, destinations and
current route state through existing navigation contracts.


### Section C17 — SkipLink

SkipLink retains its native anchor and strict TypeScript DOM/ref contract. Static semantic
utilities cover flex alignment, minimum tap height, typography and radius. Native CSS retains
fixed logical placement, padding and inverse anchor color, the hidden/focused geometry,
focus shadow and ring, reduced motion and print hiding. The fuller utility class list measured
44,554 gzipped bytes against the unchanged aggregate limit of 44,544 bytes, so fixed positioning
and padding stay in CSS. The shell continues to supply its localized label and focus callback.


### Section C18 — LiveRegion

LiveRegion retains its persistent native status/alert region in strict TypeScript, with
politeness, atomic updates, native div refs and DOM attributes. The shared `ag-sr-only` rule
remains the accessibility primitive: it includes important clipping and layout declarations
used across the design system and storefront, so a separate Tailwind hiding rule would
duplicate behavior and could change visibility precedence. The shared shell/document own
localized announcement text and timing; the region remains mounted while messages change.


### Section C19 — LoadMore

LoadMore uses native TypeScript for its public props and root ref, with static semantic
utilities for flex layout and gap. Native CSS retains alignment, logical margin, text and
progress geometry/colors. A fuller utility candidate measured 44,580 gzipped bytes against
the unchanged aggregate limit of 44,544 bytes. The narrower utility list fits within that
limit. The visible status and decorative progress remain when paging completes; the shared
Button handles the busy state and link semantics. The catalog feature retains authority over
counts, destinations, localized labels and focus after loading.

### Section C20 — Pagination

Pagination uses native TypeScript for its public props, navigation ref and page range.
The page list uses a static semantic flex utility. A fuller list utility candidate measured
44,564 gzipped bytes against the unchanged aggregate limit of 44,544 bytes; the narrower
utility measures 44,542 bytes. Native CSS retains wrapping, alignment, spacing, control geometry,
anchor color and decoration, focus, disabled and current-page states, and forced colors.
React Aria retains button and link behavior. Native click capture, as in Button, lets in-place
callbacks cancel link navigation for keyboard and pointer activation. The Journal feature
retains paging, localized URLs, and focus management.

### Section C21 — Breadcrumb

Breadcrumb uses native TypeScript for its public navigation props, items and fixture.
The list uses a static padding utility. The broader list, item and separator utility
candidate measured 44,584 gzipped bytes before preserving React Aria's callback-only
activation. The final implementation measures 44,544 bytes against the unchanged
44,544-byte aggregate budget. Native CSS retains the remaining layout, spacing,
typography, anchor colors and decoration, focus, current-page truncation and TV
sizing. React Aria retains breadcrumb semantics and callback-only keyboard activation.
Native click capture lets URL-backed callbacks cancel pointer and keyboard navigation.


### Section C22 — SectionHeader

SectionHeader exposes its native heading levels, action slots, control callbacks and div ref
through strict TypeScript. Static semantic utilities supply the root flex layout and gap,
and the arrow group flex layout. The fuller utility candidate measured 44,586 gzipped bytes
against the unchanged 44,544-byte aggregate limit; the final implementation measures
44,542 bytes. Native CSS retains container queries, responsive typography, Persian accent
style and remaining layout. The React Aria IconButton controls retain accessible names,
keyboard activation and disabled states. Storefront callers continue to supply content and
carousel state.


### Section C23 — Stepper

Stepper defines its public step, caption, callback and conditional native root ref contracts
in strict TypeScript. The list uses a static flex utility. The fuller utility candidate
measured 44,624 gzipped bytes against the unchanged aggregate limit of 44,544 bytes;
the narrower utility measures 44,543 bytes. Native CSS retains wrapping, connectors,
spacing, button and dot geometry, focus indicators, compact styling and forced colors.
The ordered list and React Aria buttons retain accessible progress and completed-step
navigation. Storefront callers continue to supply the localized labels, numbers and captions.


### Section C24 — Tabs

Tabs defines native TypeScript contracts for items, selection, variants, callbacks, refs and
list and panel styling. The tab list uses a static flex utility. The fuller Tailwind Variants
candidate measured 44,642 gzipped bytes against the unchanged 44,544-byte aggregate limit;
the final static implementation measures 44,542 bytes. Native CSS retains pill layout,
spacing, focus and selected indicators, touch target sizing and forced colors. React Aria
continues to manage keyboard interaction, RTL and accessible panel linkage.


### Group 1 — Icon and VendraProvider

Icon exposes its span ref, bundled glyph name, size, accessible label and style overrides
through native TypeScript. Static semantic utilities supply inline-block display and fixed
flex sizing. Inline styles retain the dynamic density-scaled or CSS length, color and local
SVG mask; native CSS retains the forced-color rules. Unknown glyph names render empty and
warn once, including names inherited from the ordinary object prototype. VendraProvider
exposes the native locale, offered languages, wording, routing, analytics and density
contracts. Its context composition preserves inheritance and has no visual wrapper. The
storefront composition continues to supply the store's enabled languages and routing.
The combined migration measures 44,542 gzipped bytes against the existing 44,544-byte
aggregate limit.

### Group 2 — Feedback

Alert, EmptyState, ErrorBoundary, ErrorSummary and OfflineNotice expose native strict
TypeScript contracts. Static semantic utilities supply the alert and message-body flex
layout, empty-state layout and actions, error-list layout, and the visible offline band.
Native CSS retains contextual tone colors, responsive typography and wrapping, logical
spacing, link targets and forced colors. ErrorBoundary composes Alert and Button with
localized recovery wording, and ErrorSummary composes Alert with native field links and
focus management. OfflineNotice retains the persistent live region and its timer cleanup.
The Tailwind Variants candidate for Alert measured 44,570 gzipped bytes against the
unchanged 44,544-byte aggregate budget. The typed static implementation measures
44,514 bytes. Existing semantic classes remain available to contextual consumers.

### Group 3 — Interactive surfaces

Accordion, Dialog and Tooltip expose strict native TypeScript contracts for their
selection, placement, content, callbacks and native refs. Static semantic utilities
supply the disclosure trigger, dialog header and footer, and tooltip wrapper display.
The fuller utility candidate measured 44,546 gzipped bytes against the unchanged
44,544-byte aggregate budget; the final implementation measures 44,531 bytes. Native CSS retains alignment, logical spacing, measured
panel transitions, RTL drawer animation, overlay sizing and forced colors. React Aria
continues to manage disclosure state, modal focus and dismissal, and tooltip positioning
and keyboard interactions. Tooltip retains its touch toggle and outside-tap handling.
The standalone bilingual gallery uses the same dialog layout utilities.


### Group 4 — Notifications

Toast and ToastRegion share native strict TypeScript content, action and queue contracts.
Static utilities supply the toast and region flex layouts, message sizing and close-button
grid. The tone variant runtime candidate measured 44,587 gzipped bytes against the unchanged
44,544-byte aggregate limit; the typed static implementation measures 44,531 bytes.
Native CSS retains semantic inverse tone colors, focus indicators, touch targets, logical
positioning, animation, forced colors and print behavior. React Aria retains notification
announcements, F6 navigation, focus and timer management. ToastQueue preserves persistent
actionable notifications and the minimum ten-second timeout for informational notifications.
The current React Aria version registers the localized default notification landmark when
the queue first becomes visible. F6 navigation and focus-paused timers are verified on
that storefront path. A fixed custom region label on an initially empty queue has an
existing landmark-registration limitation, also reproduced on the pre-migration revision.

### Group 5 — Image components

Picture and ArchFrame expose native strict TypeScript contracts and share the existing
provider-independent `Photo` type through type-only imports. Static component utilities
supply the responsive picture wrapper and frame display. The ArchFrame Tailwind Variants
candidate measured 44,609 gzipped bytes against the unchanged 44,544-byte aggregate limit;
the static implementation measures 44,542 bytes. Native CSS retains placeholder styling,
semantic frame shapes, compound thumbnail geometry, child image sizing, motion and RTL
caption typography. Picture preserves responsive candidate order, native lazy loading,
priority, decoding and fallback recovery, including valid decoded zero-width candidates.

### Group 6 — Media components

Carousel, Gallery and Lightbox expose native strict TypeScript contracts. Carousel keeps
its generic item renderer, state callback and imperative scroller handle. Gallery and
Lightbox consume the shared provider-independent `Photo` type, and product gallery
viewer items supply their ordered photo index as the item ID. Static component utilities
supply the carousel positioning, gallery column layout and lightbox dot layout. Native
CSS retains container-dependent scroll columns, logical bleed and snap positions,
print wrapping, responsive image geometry, full-screen stage layout, focus, motion and
forced colors. React Aria retains modal focus, dismissal and accessible dot controls.
The Carousel and Gallery Tailwind Variants candidate measured 44,603 gzipped bytes
against the unchanged 44,544-byte aggregate limit. The final static implementation
measures 44,540 bytes.

### Group 7 — Value display

Price and Meter expose native strict TypeScript contracts for formatted amounts,
size variants, numeric ranges, accessible labels and native refs. Static component
utilities supply price layout and tabular digits, meter column and header layout,
and meter track clipping. The Tailwind Variants
candidate measured 44,608 gzipped bytes against the unchanged 44,544-byte aggregate
limit; the final static implementation measures 44,543 bytes. Native CSS retains
semantic sizing, spacing, bidi isolation, dynamic fill geometry, transition
and forced colors. Price continues to consume amounts formatted by the application.
Meter retains its native accessible role, clamped values and localized percentages.

### Group 8 — Storefront shell

AnnouncementBar and BottomTabBar expose native strict TypeScript contracts for
content, native refs, dismissal, navigation items and counts. Component utilities
supply the inverse banner layout, equal-column navigation grid, tab alignment and
icon positioning. BottomTabBar uses Tailwind Variants lite for its current state.
Native CSS retains safe-area padding, logical badge and dismiss-button placement,
semantic colors, keyboard focus, touch sizing and print rules. React Aria continues
to handle link and button interaction.

TrustSeal now belongs to the storefront shell, with direct imports in the main
and checkout footers. Its strict presentation contract retains issuer URLs,
localized names, native image loading and failure recovery, and the origin
referrer policy. Static utilities provide the tile layout, following the feature
boundary that restricts variant-runtime imports to reusable UI. The tenant seal
validation and provider contracts remain authoritative. The migration measures
44,300 gzipped bytes against the unchanged 44,544-byte aggregate limit.

### Group 9 — Maps

PlacesMap remains reusable and exposes strict native TypeScript contracts for
validated points, markers, and the lazy Leaflet loader. LocationPicker now
belongs to delivery, with explicit account and bag imports. The shared map
frame uses static component utilities, alongside delivery layout utilities.
Native CSS retains Leaflet marker, tooltip, focus and touch integration and
physical pin geometry. Coordinates, geolocation, fallback and provider
settings remain governed by the existing storefront contracts.

### Group 10 — Catalog and Journal

ProductCard, CategoryCard and StockStatus now belong to Catalog, and BlogCard
belongs to Journal. Each exposes a native strict TypeScript presentation contract.
Catalog and homepage provider contracts express their data directly, including
formatted prices, product-name roles, availability and saved-action state. Static
component utilities supply card, image, metadata and stock layouts, following
the feature import boundary. Shared image-frame and placeholder CSS remains
available to Gallery and LineItem. Native CSS retains stretched links, focus
rings, directional controls, Persian title typography, image motion and
container-dependent Journal layout. The internal React Aria button and link
primitives preserve native navigation and independent favorite activation.
The aggregate reusable package measures 42,029 gzipped bytes against the
unchanged 44,544-byte limit.

### Group 11 — Customer components

AddressCard and ReminderRow belong to customer account, and CodeInput belongs
to customer sign-in. These native TypeScript components retain shared Card
surface defaults, localized action labels, logical layout and the single
accessible code input. Static component utilities provide layout and typography.
Native CSS retains print pagination, logical button offset, reminder state and
container layout, and code numeric typography and tracking for Persian.
CodeInput preserves SMS autofill and Web OTP cancellation, with explicit
four-digit, Web OTP-disabled reuse by the presentation PIN controls.
The aggregate reusable package measures 40,754 gzipped bytes against the
unchanged 44,544-byte limit.

### Group 12 — Commerce components

LineItem belongs to cart, OrderSummary and PromoCodeField to pricing, and
OrderTimeline to order tracking. Their native TypeScript contracts receive
formatted prices, stock bounds, discount results and progress from owning
features. Static semantic utilities provide layout, gaps, sizing and typography.
Native CSS retains the narrow cart container layout, identifier typography,
localized notes, disclosure focus, timeline state markers and forced colors,
print rules, and the promo field's shared input/action grid and focus ring.
The internal React Aria button and link preserve interaction semantics.
The aggregate reusable package measures 38,758 gzipped bytes against the
unchanged 44,544-byte limit.

### Group 13 — Payment components

PaymentCard and PaymentStatus belong to checkout. Native TypeScript contracts
retain supplied transfer details, localized digits, successful copy feedback,
existing payment states, focus, callbacks and redirect descriptors. Static
semantic utilities supply layout and spacing; native CSS retains numeric
typography, print pagination and the contextual form layout. EmptyState supports
heading level four to preserve the existing PaymentStatus contract. Existing
demo payment behavior is preserved within the deferred online-payment scope.
The aggregate reusable package measures 36,162 gzipped bytes against the
unchanged 44,544-byte limit.
