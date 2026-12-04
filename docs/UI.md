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

1. Scaffold reusable controls with `npm run new:component -- Name`. Keep implementation, declarations, styles, fixture, spec, and README beside the component.
2. Import the control directly. The gallery uses `src/design-system/index.js`. `VendraProvider` supplies locale and navigation.
3. Load [storefront.css](../src/design-system/storefront.css) for complete component styles and tokens. The partial [styles.css](../src/design-system/styles.css) serves [thumbnail tooling](../thumbnail.html). Follow the [layer order](../README.md#overriding-the-styles).
4. Edit tenant JSON under [`src/design-system/tokens/tenants/`](../src/design-system/tokens/tenants/) and run `npm run generate`.
5. Run `npm run dev:gallery` and open `/guidelines/ui-gallery.html`. Check Clay and Fern in English and Persian.
