// Generate tenant data, themes and brand assets. --check writes nothing.
import fs from 'node:fs';
import path from 'node:path';
import {generate} from './generate.mjs';
import {brandOutputs} from './brand.mjs';
import {tenantOutputs, tenantSlugs, tenantSpecs} from './tenants.mjs';
import {uiRoot} from '../paths.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const check = process.argv.includes('--check');
// Scan only the filenames reserved for generated tenant files.
function orphanedOutputs(slugs) {
  const readEntries = folder =>
    fs.existsSync(folder) ? fs.readdirSync(folder, {withFileTypes: true}) : [];
  const orphans = [];
  for (const [folder, pattern] of [
    [path.join(uiRoot, 'tokens/tenants'), /^([a-z0-9]+(?:-[a-z0-9]+)*)\.css$/],
    [path.join(uiRoot, 'tokens/design/tenants'), /^([a-z0-9]+(?:-[a-z0-9]+)*)\.json$/]
  ]) {
    for (const entry of readEntries(folder)) {
      const slug = pattern.exec(entry.name)?.[1];
      if (entry.isFile() && slug && !slugs.has(slug)) orphans.push(path.join(folder, entry.name));
    }
  }
  const brandRoot = path.join(root, 'public/assets/tenants');
  for (const entry of readEntries(brandRoot)) {
    if (!entry.isDirectory() || entry.name === 'default' || slugs.has(entry.name)) continue;
    const folder = path.join(brandRoot, entry.name);
    for (const file of readEntries(folder)) {
      if (file.isFile() && /^manifest-(en|fa)\.webmanifest$/.test(file.name))
        orphans.push(path.join(folder, file.name));
    }
  }
  return orphans.sort();
}

function writeOutputs(outputs) {
  for (const [target, content] of outputs) {
    const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
    if (current === content) continue;
    if (check) throw new Error(path.relative(root, target) + ' is stale. Run npm run generate.');
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.writeFileSync(target, content);
  }
}

async function main() {
  try {
    const orphans = orphanedOutputs(new Set(tenantSlugs()));
    if (check && orphans.length)
      throw new Error(
        'Generated tenant files without a source. Run npm run generate:\n' +
          orphans.map(file => path.relative(root, file)).join('\n')
      );
    generate(check);
    // Tenant themes are generated from JSON before anything reads them.
    writeOutputs(tenantOutputs());
    const {VF_STORE} = await import('../../src/storefront/store/store-config.js');
    const specs = {default: {}, ...tenantSpecs()};
    if (!specs[VF_STORE.tenant]) throw new Error('Unknown store tenant: ' + VF_STORE.tenant);
    specs[VF_STORE.tenant] = {
      ...specs[VF_STORE.tenant],
      storeName: VF_STORE.brand,
      brand: {...specs[VF_STORE.tenant].brand, ...VF_STORE.brandAssets}
    };
    writeOutputs(brandOutputs(specs));
    if (!check) for (const file of orphans) fs.unlinkSync(file);
    console.log(
      check
        ? 'Design tokens, tenant themes and the tenant list are current.'
        : 'Built design tokens and tenant themes.'
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
await main();
