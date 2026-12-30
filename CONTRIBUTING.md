# Contributing

How to change the Vendra design system. Find storefront source and tests in [docs/STOREFRONT.md](./docs/STOREFRONT.md); voice, accessibility and the release checklist in [src/design-system/gallery/brand-guide.md](src/design-system/gallery/brand-guide.md).

## Set up

```sh
npm ci                                   # install from the root lockfile
npm run dev                             # Next.js storefront at http://localhost:3000/
npm run dev:gallery                     # storefront and previews under /guidelines/
```

Use Node.js 22 (22.22.2 or later). The storefront browser suite uses Playwright's bundled Chromium by default. Install it with `npm exec -- playwright install chromium`. To use a local Google Chrome installation, run `VF_BROWSER_CHANNEL=chrome npm run test:e2e`. CI uses Playwright's Linux image.

### Verify a development dependency advisory

Run `npm ci` with the proposed lockfile, then use `npm explain <package>` to see which versions the dependency tree uses and which packages bring them in. Run `npm audit --include=dev` so the report covers tools such as Oxlint and Oxfmt. Compare the report before and after the update by advisory ID. npm can list both an affected transitive dependency and the package that depends on it for a single advisory.

For an Oxc dependency update, run `npm run check` and `npm test`. Keep `@next/eslint-plugin-next` at the same version as Next.js.

Oxlint checks application, design-system, storefront, platform, gallery, tooling, and test
JavaScript and TypeScript. `npm run lint:fix` applies safe fixes. Oxfmt uses the existing formatting
scope and excludes rendered HTML, Markdown, generated output, fixtures listed in its config, and
vendored assets. Tailwind class sorting is disabled so that class order is preserved. Stylelint
checks CSS rules and the two TypeScript projects continue to check types. Editors with Oxc support
can use the repository's `.oxlintrc.json` and `.oxfmtrc.json` directly. [Oxc editor setup](https://oxc.rs/docs/guide/usage/linter/editors)

Oxlint runs the upstream Next.js relative-navigation rule and the upstream React deprecation rule
through its JavaScript plugin interface. Their npm peer dependencies bring in ESLint. The lint
command runs only Oxlint. The native React Compiler lint preset uses fixed compiler settings,
so the ESLint rules validating plugin-specific compiler configuration and gating do not apply.
The Next.js build still validates the compiler configuration it uses.

## Every change

Storefront changes follow the [provider contracts and parity matrix](docs/PROVIDER-CONTRACTS.md).
Use strict feature-owned TypeScript contracts, update both providers (or document
an unsupported capability with evidence), use shared presentation, and verify
both modes and enabled locales. Keep legacy branch exceptions out of new code.
Never use demo fixtures to fill live failures.

1. Edit the sources: `src/design-system/components/`, `src/design-system/tokens/`, `src/app/`, `src/design-system/gallery/`. Never edit `src/design-system/tokens/design/`, `.generated/` or a tenant's generated `.css`: the build writes them.
2. `npm run format`, then `npm run generate`.
3. Run `npm run check` to verify generated files, formatting, Oxlint and CSS lint (colours only from tokens, start/end instead of left/right).
4. `npm test`: types, storefront logic, copy parity, the package's server render, its size budget and the API contract.
5. After a change to a component, its CSS, tokens or `src/design-system/storefront.css`: `npm run test:e2e`. Storefront tests run against a fresh production build, then source fixtures and component tests run on the development server. Every guideline card and storefront page is screenshot-compared and checked with axe, and every component's own spec runs. When a screenshot differs, open its `-actual.png` and accept it (`npm run test:e2e:update`) only if the change is the one you meant. The Linux baselines are refreshed by the **Update screenshots** workflow (or the same command inside Playwright's Docker image).
6. Include updated generated tokens and tenant styles in the pull request.

Run one unit suite from the repository root with `node --test tests/api-contract.test.mjs`. Add `--watch` before the file path to rerun it while you edit.

### Tenant source and generated outputs

- **Edit:** tenant specs in `src/design-system/tokens/tenants/*.json`, base token CSS, and the hand-written email templates in `src/communications/templates/email/email-templates.js`.
- **Generate and commit:** tenant CSS, `tokens/tenants.css`, `tokens/theme.schema.json`, `tokens/design/`, `.generated/tenant-slugs.js`, `.generated/tenants.js`, `.generated/tenant-email-themes.js`, and generated brand assets under `public/assets/`. Run `npm run generate`; `npm run check` rejects stale output. The email templates import tenant palettes from the generated module; generation never rewrites template source.
- **Build only, do not commit:** `.next/`, `.generated/export/`, and prepared gallery/fixture files under `public/` outside `public/assets/`. Run `npm run dev:gallery` to prepare the gallery and fixtures, including the email preview. Run `npm run build:demo` to write the demo export to `.generated/export/`.

## Demo deployment

The **CI** workflow publishes the GitHub Pages demo after a push to `master` only when
the unit tests, browser tests, and production tools/build/performance budgets all
succeed. Failed, cancelled, or skipped checks prevent deployment. Pull requests do not deploy.

The deployment uses the same Pages export that passed the smoke tests. CI keeps the artifact
for seven days so a failed deployment can be retried with the tested files. After the artifact
expires, run CI on `master` to build and test a fresh export.

Changes confined to `.github/` skip the browser tests on push, so they also skip deployment.
To deploy those changes or manually redeploy, open **Actions → CI → Run workflow**, select
`master`, and run it. This runs every check before building and deploying the same commit.
Manual CI runs on other branches do not deploy. Pages deployments run one at a time.

## A new component

Put reusable UI in `src/design-system/components/<Name>/`, UI shared by storefront routes in `src/storefront/shell/components/`, and feature-owned UI in the capability’s `components/` directory. See [Vendra UI ownership](docs/UI.md).

```sh
npm run new:component -- Name           # typed component, optional CSS, README, fixture and spec
npm run new:component -- Name --wording # plus English and Persian wording
npm run new:component -- Name --no-css  # when it reuses existing component classes
```

The `--` matters: without it npm keeps the flags for itself. The generator adds the folder, imports its CSS in `src/design-system/components/index.css`, adds it to the gallery inventory (`src/design-system/index.js`) and, with `--wording`, adds its type to `ComponentMessages`. Then:

- **Fill in the TODOs.** Build on React Aria Components for anything interactive, on `Field` for form controls, and on the existing components (Alert, Button, Price…) before writing new markup. Use typed Tailwind Variants from `tailwind-variants/lite` by default for variant APIs. Use typed static utilities when a measured runtime cost would exceed an existing component bundle budget, documenting the exception in `docs/UI.md` and preserving the budget. Use `tw:component:` defaults and plain `tw:` consumer utilities. Keep `ag-…` hooks for existing contextual consumers, and native CSS where justified. Tenant data (copy, prices, contact) comes in as props. See [the pilot conventions](docs/UI.md#section-b--button-and-iconbutton-pilot).
- **Wording.** A component's own words (accessible names, small labels) go in its `messages.js` in English and Persian, read with `useMessages('Name', messages, props, locale)`; never an English default prop. Components that can sit on a page with both languages use `usePageLocale()`.
- **Server rendering.** Touch `window` and `document` only in effects and event handlers.
- **Test it** in `<Name>.spec.mjs`: role and name, keyboard, wording in both languages, the main props, and `expectAccessible` (axe in English and Persian). `<output>` elements count as `role=status`, so use a `<span data-test>` to show what a callback reported.
- **Use it.** `npm test` fails until a storefront page (or another component) uses it, and it belongs on a guideline card in `src/design-system/gallery/components/`.
- **Size.** `npm test` measures it gzipped (`tests/size.test.mjs`). Raise a budget only on purpose, saying why in the code and the commit.

## Breaking changes

There is no deprecation path: rename or remove a prop, and update every use in the same commit. Tenant apps upgrade to the new version. Say what broke in the commit message.

## Data and the API

The storefront's data has the shape of the Vendra API (`tests/fixtures/vendra-openapi.json`). Don't invent fields: something the API doesn't have yet goes on the list in `docs/API.md`. No Google products.

## Tenants

A new or changed theme in `src/design-system/tokens/tenants/*.json` must pass the seven Theme builder checks and the Colors → Contrast card; see [src/design-system/gallery/tenant-onboarding.md](src/design-system/gallery/tenant-onboarding.md).
