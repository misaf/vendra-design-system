# Vendra Design System

Read [CONTRIBUTING.md](CONTRIBUTING.md), [storefront architecture](docs/STOREFRONT.md),
[provider contracts and parity matrix](docs/PROVIDER-CONTRACTS.md), and
[UI ownership](docs/UI.md) before changing storefront features.

Use feature-owned strict TypeScript contracts with interchangeable demo and Laravel
providers; select providers at application composition boundaries. Shared UI
consumes capabilities and results. Validate untrusted Laravel data, preserve
tenant/customer scope, and never fall back to demo data in live mode. Keep
React Aria behavior, semantic design tokens and components separate from commerce.
Migrate JavaScript incrementally. Preserve locale opt-in, RTL and existing URLs.

Update both providers or explicitly document unsupported operations and verified
dependencies. Keep the matrix and conformance tests current. Remove legacy
presentation branch exceptions as the corresponding workstream migrates.
Run the existing import, type, lint, unit, production and relevant browser
checks; verify both modes, English/Persian and responsive layouts. Mocked
Laravel-shaped tests and real Laravel integration verification are distinct.

Use native TypeScript for newly scaffolded or migrated reusable UI. Use
`tailwind-variants/lite` for typed variants, `tw:component:` for component
defaults and ordinary `tw:` caller overrides. Keep the existing utility
cascade, token mapping and native CSS where justified. The lightweight
variant runtime counts toward the existing component budgets. See [the
coordinated pilot conventions](docs/UI.md#section-b--button-and-iconbutton-pilot).
