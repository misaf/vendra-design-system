# Vendra UI

| Ownership | Location |
| --- | --- |
| Reusable design-system components | `src/design-system/components/<Name>/` |
| Storefront components shared across routes | `src/storefront/shell/components/` |
| Components owned by a capability | That capability's `components/` directory |

Keep implementation, declarations, styles, fixture, spec and README together in the component's folder. Use `npm run new:component -- Name` to scaffold a reusable component.

Reusable UI composes other reusable components and takes storefront data through props or the provider. Shared storefront UI keeps route logic in the owning route and receives the values and callbacks it needs. The import checker enforces these boundaries and detects cycles.

- Import directly from the component folder, for example `src/design-system/components/Button/Button.jsx`. The gallery uses the exports in `src/design-system/index.js`.
- The root layout imports [`storefront.css`](../src/design-system/storefront.css), the supported entry point for all component styles and tokens. [`styles.css`](../src/design-system/styles.css) is the partial stylesheet for [thumbnail tooling](../thumbnail.html). See the [README](../README.md#overriding-the-styles) for Tailwind layer order.
- `VendraProvider` supplies locale and navigation to controls.
- Edit tenant JSON under `src/design-system/tokens/tenants/` and run `npm run generate` to regenerate CSS and design tokens. The generator validates colours, contrast and asset references.
- Run `npm run dev:gallery` and open `/guidelines/ui-gallery.html` to exercise the controls in Clay and Fern in English and Persian.
