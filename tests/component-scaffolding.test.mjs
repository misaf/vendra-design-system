import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import storefrontComponentsWithoutSpecs from './storefront-components-without-specs.json' with {type: 'json'};

const repo = path.resolve(import.meta.dirname, '..');

function assertStorefrontFixturePairs(storefront, exceptions = []) {
  const grandfathered = new Set(exceptions);
  for (const folder of fs.globSync('**/components', {cwd: storefront, withFileTypes: true})) {
    if (!folder.isDirectory()) continue;
    const directory = path.join(folder.parentPath, folder.name);
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
      if (!entry.isDirectory()) continue;
      const name = entry.name;
      const base = path.join(directory, name, name);
      const spec = fs.existsSync(base + '.spec.mjs');
      const fixture = ['.fixture.jsx', '.fixture.tsx'].some(suffix => fs.existsSync(base + suffix));
      assert.equal(
        spec,
        fixture,
        path.relative(storefront, base) + ': a spec needs its fixture and vice versa'
      );
      if (spec) assert.ok(!grandfathered.has(name), name + ' has a spec now');
      else grandfathered.delete(name);
    }
  }
  assert.deepEqual(
    [...grandfathered],
    [],
    'storefront-components-without-specs.json lists missing components'
  );
}

assertStorefrontFixturePairs(path.join(repo, 'src/storefront'), storefrontComponentsWithoutSpecs);

// Run the scaffolder in a disposable checkout.
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'vendra-components-'));
try {
  const storefront = path.join(temporary, 'src/storefront');
  const component = path.join(storefront, 'delivery/components/Sample/Sample');
  fs.mkdirSync(path.dirname(component), {recursive: true});
  for (const suffix of ['.spec.mjs', '.fixture.tsx']) {
    fs.writeFileSync(component + suffix, '');
    assert.throws(
      () => assertStorefrontFixturePairs(storefront),
      /Sample: a spec needs its fixture and vice versa/
    );
    fs.unlinkSync(component + suffix);
  }
  fs.writeFileSync(component + '.spec.mjs', '');
  fs.writeFileSync(component + '.fixture.tsx', '');
  assertStorefrontFixturePairs(storefront);

  for (const file of [
    '.oxfmtrc.json',
    'tools/new-component.mjs',
    'tools/paths.mjs',
    'src/design-system/index.js',
    'src/design-system/components/index.css',
    'src/design-system/components/Button/Button.tsx',
    'src/design-system/utils/messages.d.ts',
    'src/design-system/utils/locale.d.ts',
    'src/design-system/utils/locales.d.ts'
  ]) {
    const target = path.join(temporary, file);
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.copyFileSync(path.join(repo, file), target);
  }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(temporary, 'node_modules'), 'dir');
  const generate = (...args) =>
    spawnSync(process.execPath, [path.join(temporary, 'tools/new-component.mjs'), ...args], {
      encoding: 'utf8'
    });
  assert.notEqual(generate().status, 0, 'a component name is required');
  assert.notEqual(generate('Sample', '--level', 'atoms').status, 0, 'obsolete flags are rejected');
  const result = generate('Sample', '--wording');
  assert.equal(result.status, 0, result.stderr);
  const base = path.join(temporary, 'src/design-system/components/Sample/Sample');
  for (const suffix of ['.tsx', '.css', '.spec.mjs', '.fixture.tsx'])
    assert.ok(fs.existsSync(base + suffix), `Sample${suffix} generated`);
  const read = file => fs.readFileSync(path.join(temporary, file), 'utf8');
  assert.ok(fs.existsSync(path.join(path.dirname(base), 'README.md')));
  assert.match(fs.readFileSync(base + '.tsx', 'utf8'), /from '..\/..\/utils\/messages\.js'/);
  assert.ok(
    fs.readFileSync(base + '.spec.mjs', 'utf8').includes("from '../../../e2e/component-test.mjs'")
  );
  assert.ok(read('src/design-system/index.js').includes('./components/Sample/Sample.tsx'));
  assert.ok(read('src/design-system/components/index.css').includes('Sample/Sample.css'));
  assert.ok(read('src/design-system/utils/messages.d.ts').includes('Sample: {label: string}'));
  assert.ok(fs.existsSync(path.join(path.dirname(base), 'messages.ts')));
  assert.ok(!fs.existsSync(base + '.d.ts'));
  assert.match(fs.readFileSync(base + '.tsx', 'utf8'), /tw:component:flex/);
  const typed = spawnSync(
    process.execPath,
    [
      path.join(repo, 'node_modules/@vendra/typescript-native/bin/tsc'),
      '--ignoreConfig',
      '--noEmit',
      '--strict',
      '--module',
      'esnext',
      '--moduleResolution',
      'bundler',
      '--target',
      'es2023',
      '--jsx',
      'react-jsx',
      '--allowImportingTsExtensions',
      '--types',
      'react',
      base + '.tsx',
      base + '.fixture.tsx'
    ],
    {cwd: temporary, encoding: 'utf8'}
  );
  assert.equal(typed.status, 0, typed.stdout + typed.stderr);
  assert.notEqual(generate('Sample').status, 0, 'duplicate scaffold is rejected');
  assert.notEqual(generate('Button').status, 0, 'existing components are protected');
  const noCss = generate('Unstyled', '--no-css');
  assert.equal(noCss.status, 0, noCss.stderr);
  assert.ok(
    !fs.existsSync(path.join(temporary, 'src/design-system/components/Unstyled/Unstyled.css'))
  );
  assert.ok(!read('src/design-system/components/index.css').includes('Unstyled'));
} finally {
  fs.rmSync(temporary, {recursive: true, force: true});
}
console.log('Passed: component scaffolding and storefront fixture coverage.');
