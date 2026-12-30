// Each storefront page folder owns its sources and shares the runtime.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import playwrightPackage from '@playwright/test/package.json' with {type: 'json'};

import {fixtureOutput, fixtureSource} from '../tools/next/fixture-paths.mjs';
import {customCss, tailwindCss} from '../tools/next/fixture-styles.mjs';
import {featureFiles, routeFolders} from './storefront-sources.mjs';

const root = path.resolve(import.meta.dirname, '..');
for (const [name, folder] of Object.entries(routeFolders)) {
  const {logic, screen, view} = featureFiles(name);
  const files = fs.readdirSync(path.join(root, folder));
  for (const name of ['tailwind.css', 'custom.css'])
    assert.ok(!files.includes(name), folder + ' duplicates ' + name);
  assert.ok(files.includes(logic), folder + ' must own its behavior source');
  assert.ok(files.includes('copy.js'), folder + ' must own its copy source');
  assert.ok(files.includes('styles.css'), folder + ' must own its custom CSS source');
  for (const name of [screen, view])
    assert.ok(files.includes(name), folder + ' must have its ' + name);
  const markup = fs.readFileSync(path.join(root, folder, view), 'utf8');
  assert.ok(!/\bstyle=\{/.test(markup), folder + ' must keep custom styles in CSS classes');
}
console.log('Passed page folders: sources, views and no duplicated runtime CSS.');

const tailwind = await tailwindCss(root);
assert.ok(!tailwind.includes('.vf-'), 'Custom selectors must stay out of the Tailwind output');
const custom = customCss(root);
assert.ok(
  tailwind.includes('.tw\\:hover\\:bg-sunken'),
  'Tailwind must compile the migrated hover state'
);
assert.ok(tailwind.includes('@layer defaults'), 'the default variant utility layer is compiled');
for (const selector of [
  'tw\\:component\\:h-control-md',
  'tw\\:component\\:border-e-transparent',
  'tw\\:component\\:align-middle',
  'tw\\:component\\:size-\\[48px\\]',
  'tw\\:component\\:rounded-\\[50\\%\\]',
  'tw\\:component\\:wrap-anywhere',
  'tw\\:component\\:m-\\[2px_0_0\\]',
  'tw\\:component\\:bg-card',
  'tw\\:component\\:\\[box-shadow\\:var\\(--shadow-md\\)\\]',
  'tw\\:component\\:bg-\\[var\\(--success-soft\\)\\]',
  'tw\\:component\\:text-\\[color\\:var\\(--text-info\\)\\]',
  'tw\\:component\\:border-surface-strong',
  'tw\\:component\\:shrink-0',
  'tw\\:component\\:control-hover\\:bg-action-hover',
  'tw\\:component\\:size-tap',
  'tw\\:component\\:h-tap',
  'tw\\:component\\:cursor-grab',
  'tw\\:component\\:border-input',
  'tw\\:component\\:placeholder\\:text-quiet',
  'tw\\:component\\:items-start',
  'tw\\:component\\:text-transparent',
  'tw\\:component\\:min-h-control-lg',
  'tw\\:component\\:tabular-nums',
  'tw\\:component\\:bg-input',
  'tw\\:component\\:pe-5h',
  'tw\\:component\\:whitespace-nowrap',
  'tw\\:px-2'
]) {
  assert.ok(
    tailwind.includes('.' + selector),
    selector + ' must be generated from native component sources'
  );
}
assert.ok(
  custom.includes('.vf-product-add .ag-btn'),
  'Component internals remain explicit custom exceptions'
);
assert.ok(!/@(?:apply|theme|source|import)\b/.test(custom));

// CI and "Update screenshots" run in Playwright's Linux image; it must be the same version as
// @playwright/test, or the browser differs from the one the -linux baselines were taken with.
const playwright = playwrightPackage.version;
const workflows = path.resolve(root, '.github/workflows');
for (const name of fs.readdirSync(workflows)) {
  for (const [, tag] of fs
    .readFileSync(path.join(workflows, name), 'utf8')
    .matchAll(/mcr\.microsoft\.com\/playwright:v([\w.-]+?)-\w+\b/g))
    assert.equal(
      tag,
      playwright,
      name + ' uses Playwright image v' + tag + '; @playwright/test is ' + playwright
    );
}
console.log('Passed: the CI Playwright image matches @playwright/test ' + playwright + '.');

test('relocated design-system cards resolve their local assets', () => {
  assert.equal(fs.existsSync(path.join(root, 'ui_kits')), false);
  const read = file => fs.readFileSync(path.join(root, file), 'utf8');
  const htmlFiles = dir =>
    fs
      .readdirSync(path.join(root, dir), {withFileTypes: true})
      .flatMap(e =>
        e.isDirectory()
          ? ['node_modules', 'e2e'].includes(e.name)
            ? []
            : htmlFiles(dir + '/' + e.name)
          : e.name.endsWith('.html')
            ? [dir + '/' + e.name]
            : []
      );
  const cards = [
    'src/design-system/components',
    'src/design-system/gallery',
    'src/communications/previews',
    'e2e/fixtures'
  ]
    .flatMap(htmlFiles)
    .filter(f => read(f).startsWith('<!-- @dsCard'));
  assert.ok(cards.length >= 30, 'found ' + cards.length + ' cards');
  for (const card of cards)
    for (const [, url] of read(card).matchAll(
      /<(?:script|link)\b[^>]*?(?:src|href)="([^"#:]+?)(?:[?#][^"]*)?"/g
    ))
      assert.ok(
        fs.existsSync(
          path.join(root, fixtureSource(path.join(path.dirname(fixtureOutput(card)), url)))
        ),
        card + ' → ' + url
      );
});
