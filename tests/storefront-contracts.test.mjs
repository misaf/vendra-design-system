import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {generate} from '../tools/build/generate.mjs';
import {featureFiles, routeFolders} from './storefront-sources.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

generate(true);

// Pages may delegate their main landmark to a rendered app layout. An unused import must not
// satisfy the skip-link contract; only follow named JSX imports that the source renders.
function exposesMain(file, visited = new Set()) {
  if (visited.has(file)) return false;
  visited.add(file);
  const code = fs.readFileSync(file, 'utf8');
  if (/<main\s+id="main"/.test(code)) return true;
  for (const match of code.matchAll(/import\s*\{([^}]+)\}\s*from ['"](\.[^'"]+)['"]/g)) {
    const target = path.resolve(path.dirname(file), match[2]);
    const source = path.relative(root, target).split(path.sep).join('/');
    if (!source.startsWith('src/storefront/') || !source.includes('/components/')) continue;
    const importedFile = [target, target + '.tsx', target + '.jsx'].find(
      file => fs.existsSync(file) && fs.statSync(file).isFile()
    );
    if (!importedFile) continue;
    for (const imported of match[1].split(',')) {
      const [name, localName = name] = imported.trim().split(/\s+as\s+/);
      if (new RegExp('<' + localName + '\\b').test(code) && exposesMain(importedFile, visited))
        return true;
    }
  }
  return false;
}

for (const [name, folder] of Object.entries(routeFolders)) {
  assert.ok(
    exposesMain(path.join(root, folder, featureFiles(name).view)),
    folder + ' must expose the skip-link destination'
  );
}

// Hydration and route behavior are covered by the storefront browser suites.
// Layout never branches on a JavaScript breakpoint: the shell and every view render all their
// structures and CSS picks one, so the first paint already matches the final layout.
for (const file of ['src/storefront'].flatMap(folder =>
  fs
    .readdirSync(path.join(root, folder), {recursive: true})
    .filter(
      file =>
        /(?:\.[jt]sx|(?:^|[\\/])use[A-Z]\w*\.js)$/.test(file) && !/\.fixture\.[jt]sx$/.test(file)
    )
    .map(file => path.join(folder, file))
))
  assert.doesNotMatch(read(file), /\b(v|S)\.(mob|desk|compactShop)\b/, file);
console.log('Passed: no view lays out from a JavaScript breakpoint.');
