import fs from 'node:fs';
import path from 'node:path';
import {repo} from './paths.mjs';

const docs = [
  'CONTRIBUTING.md',
  'AGENTS.md',
  'docs/STOREFRONT.md',
  'docs/UI.md',
  'docs/PROVIDER-CONTRACTS.md',
  'docs/PILOT-AUDIT.md'
];
const read = file => fs.readFileSync(path.join(repo, file), 'utf8');
const errors = [];

for (const file of docs) {
  const contents = read(file);
  // Check inline relative file links in these guides. External URLs and anchors are excluded.
  for (const [, target] of contents.matchAll(/\]\(([^)\s]+)\)/g)) {
    const relative = target.split(/[?#]/, 1)[0];
    if (!relative || /^(?:[a-z][a-z\d+.-]*:|\/)/i.test(relative)) continue;
    if (!fs.existsSync(path.resolve(repo, path.dirname(file), decodeURIComponent(relative)))) {
      errors.push(file + ' links to missing path ' + target);
    }
  }
}

const {devDependencies} = JSON.parse(read('package.json'));
const documentedTailwind = read('docs/STOREFRONT.md').match(/\*\*Tailwind (\d+\.\d+\.\d+),/)?.[1];
for (const name of ['tailwindcss', '@tailwindcss/postcss']) {
  if (documentedTailwind !== devDependencies[name]) {
    errors.push(
      'docs/STOREFRONT.md must document Tailwind ' + devDependencies[name] + ' from ' + name
    );
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}
