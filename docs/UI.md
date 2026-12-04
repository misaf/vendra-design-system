# Vendra UI

| Ownership | Location |
| --- | --- |
| Reusable design-system components | `src/design-system/components/<Name>/` |
| Storefront components shared across routes | `src/storefront/shell/components/` |
| Components owned by a capability | That capability's `components/` directory |

## Component README terminology

Some component READMEs use Atomic Design terms to describe the role a component plays in a composition. The ownership table above determines its location and import rules for every role. Use the role when it helps explain the component's scope.

| Term | Role | Ownership example |
| --- | --- | --- |
| Atom | A basic UI control used directly or as part of a larger component. | The reusable [Button](../src/design-system/components/Button/README.md). |
| Molecule | A small group of elements that serves one purpose. | The shared storefront [StorefrontPageHeading](../src/storefront/shell/components/StorefrontPageHeading/README.md) groups heading, intro and metadata. |
| Organism | A complete section of an interface, composed of controls or smaller groups. | The shared storefront [StorefrontHeader](../src/storefront/shell/components/StorefrontHeader/README.md) groups brand, navigation and tools. |
| Template | A layout that places sections in slots and owns their order and structure. | The checkout-owned [StorefrontCheckoutLayout](../src/storefront/checkout/order-checkout/components/StorefrontCheckoutLayout/README.md) places checkout notices, delivery, payment and summary content. |

## Working with components

Keep implementation, declarations, styles, fixture, spec and README together in the component's folder. Use `npm run new:component -- Name` to scaffold a reusable component.

Reusable controls receive storefront data through props or the provider. Feature-owned controls stay with the feature even when another route uses them. For example, delivery owns the [DeliverySlotPicker](../src/storefront/delivery/components/DeliverySlotPicker/README.md), and the bag supplies the available slots and selection callbacks. The [import checker](./STOREFRONT.md#import-boundaries) enforces component boundaries and detects cycles.

- Import directly from the component folder, for example `src/design-system/components/Button/Button.jsx`. The gallery uses the exports in `src/design-system/index.js`.
- The root layout imports [`storefront.css`](../src/design-system/storefront.css), the supported entry point for all component styles and tokens. [`styles.css`](../src/design-system/styles.css) is the partial stylesheet for [thumbnail tooling](../thumbnail.html). See the [README](../README.md#overriding-the-styles) for Tailwind layer order.
- `VendraProvider` supplies locale and navigation to controls.
- Edit tenant JSON under `src/design-system/tokens/tenants/` and run `npm run generate` to regenerate CSS and design tokens. The generator validates colours, contrast and asset references.
- Run `npm run dev:gallery` and open `/guidelines/ui-gallery.html` to exercise the controls in Clay and Fern in English and Persian.
