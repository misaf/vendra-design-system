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
