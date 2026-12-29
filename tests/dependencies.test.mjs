// Verify the pinned compilers and keep React context dependencies on one installation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const repo = path.resolve(import.meta.dirname, '..');
const readJson = file => JSON.parse(fs.readFileSync(path.join(repo, file), 'utf8'));
const storefront = readJson('package.json');
const pins = {...storefront.dependencies, ...storefront.devDependencies};

// These must resolve to one instance at runtime, whoever declares them.
const singletons = [
  'react',
  'react-dom',
  'react-aria-components',
  '@internationalized/date',
  '@types/react'
];
const lock = readJson('package-lock.json');

// The lightweight variant runtime is pinned, and its declaration peer is dev-only.
for (const [section, name] of [
  ['dependencies', 'tailwind-variants'],
  ['devDependencies', 'tailwind-merge']
]) {
  const version = storefront[section][name];
  assert.match(version, /^\d+\.\d+\.\d+$/, name + ' should be pinned exactly');
  assert.equal(lock.packages[''][section][name], version);
  assert.equal(lock.packages['node_modules/' + name].version, version);
}
assert.ok(
  !storefront.dependencies['tailwind-merge'],
  'Tailwind Merge is a declaration peer, not the runtime override mechanism'
);

// Oxc and its compatibility plugins are checked together with the lockfile.
for (const name of ['oxlint', 'oxfmt', '@next/eslint-plugin-next', 'eslint-plugin-react']) {
  const version = storefront.devDependencies[name];
  assert.match(version, /^\d+\.\d+\.\d+$/, name + ' should be pinned exactly');
  assert.equal(lock.packages[''].devDependencies[name], version, name + ' lockfile pin');
  assert.equal(lock.packages['node_modules/' + name].version, version, name + ' lockfile version');
}
assert.equal(
  storefront.devDependencies['@next/eslint-plugin-next'],
  storefront.dependencies.next,
  'The Next.js compatibility rule must track Next.js'
);

// TypeScript 7 runs typecheck. Next consumes the TypeScript 6 API.
for (const [alias, target] of [
  ['@vendra/typescript-native', 'typescript'],
  ['typescript', '@typescript/typescript6']
]) {
  const spec = storefront.devDependencies[alias];
  const version = spec?.slice(('npm:' + target + '@').length);
  assert.match(spec ?? '', new RegExp('^npm:' + target + '@\\d+\\.\\d+\\.\\d+$'));
  const entry = 'node_modules/' + alias;
  assert.equal(lock.packages[''].devDependencies[alias], spec, alias + ' lockfile pin');
  assert.equal(lock.packages[entry]?.name, target, alias + ' lockfile alias target');
  assert.equal(lock.packages[entry]?.version, version, alias + ' lockfile version');

  const installed = fs.existsSync(path.join(repo, entry, 'package.json'))
    ? readJson(entry + '/package.json')
    : {};
  assert.equal(installed.name, target, alias + ' missing or incorrect package (run npm ci)');
  assert.equal(installed.version, version, alias + ' installed version (run npm ci)');
}

for (const name of singletons) {
  const version = pins[name];
  assert.match(version, /^\d+\.\d+\.\d+$/, name + ' should be pinned exactly');

  // The lockfile installs it once, hoisted to the root, at the pinned version.
  const copies = Object.keys(lock.packages).filter(
    key => key === 'node_modules/' + name || key.endsWith('/node_modules/' + name)
  );
  assert.deepEqual(copies, ['node_modules/' + name], name + ' is installed more than once');
  assert.equal(lock.packages['node_modules/' + name].version, version, name + ' lockfile version');

  // And node_modules agrees (catches a stale install after a manifest change).
  const installed = path.join(repo, 'node_modules', name, 'package.json');
  if (fs.existsSync(installed))
    assert.equal(
      JSON.parse(fs.readFileSync(installed, 'utf8')).version,
      version,
      name + ' installed version (run npm ci)'
    );
}
