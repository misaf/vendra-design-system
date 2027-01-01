// Serve the existing fixture documents and their compiled React entrypoints from Next dev.
import {copyFile, mkdir, readdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, join, normalize, relative} from 'node:path';
import {rolldown} from 'rolldown';

import {repo, uiFolder as ui, componentsFolder as components} from '../paths.mjs';
import {customCss, tailwindCss} from './fixture-styles.mjs';
import {
  communicationsPreviews,
  emailTemplates,
  fixtureOutput,
  fixtureSource,
  gallery
} from './fixture-paths.mjs';

const root = repo;
const publicDir = join(root, 'public');
const leafletDir = join(publicDir, 'apps/storefront/_vendor/leaflet');
const tenantTheme = ui + '/tokens/tenant-theme.js';
const componentDirs = {
  'design-system': [components],
  storefront: ['src/storefront']
};

async function list(dir, ...suffixes) {
  return (await readdir(join(root, dir), {recursive: true}))
    .filter(file => suffixes.some(suffix => file.endsWith(suffix)))
    .map(file => join(dir, file));
}

async function copy(file) {
  const to = join(publicDir, fixtureOutput(file));
  await mkdir(dirname(to), {recursive: true});
  await copyFile(join(root, file), to);
}

const entries = new Set([emailTemplates]);
for (const dir of [gallery, components, 'e2e/fixtures', communicationsPreviews]) {
  for (const file of await list(dir, '.html')) {
    let html = await readFile(join(root, file), 'utf8');
    const uiStyles = /<link\b[^>]*href="[^"]*\/ui\/(?:storefront|styles)\.css"[^>]*>/;
    if (uiStyles.test(html) && !html.includes('/_runtime/tailwind.css')) {
      const utilities = relative(dirname(fixtureOutput(file)), '_runtime/tailwind.css');
      html = html.replace(
        uiStyles,
        match => `<link rel="stylesheet" href="${utilities}">\n${match}`
      );
    }
    for (const match of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)) {
      const src = match[1];
      if (/^(https?:|\/\/)/.test(src)) continue;
      const url = src.startsWith('/')
        ? src.slice(1)
        : normalize(join(dirname(fixtureOutput(file)), src));
      const path = fixtureSource(url);
      if (match[0].includes('type="module"')) {
        entries.add(path);
        html = html.replace(match[0], match[0].replace(/\.jsx(?=")/, '.js'));
      } else if (path !== tenantTheme) {
        await copy(path);
      }
    }
    const to = join(publicDir, fixtureOutput(file));
    await mkdir(dirname(to), {recursive: true});
    await writeFile(to, html);
  }
}

// The Theme builder loads this classic script before its React card. Bundle the
// Node entry point to keep the same URL and window.VF_TENANT_THEME API.
const themeBundle = await rolldown({input: join(root, tenantTheme), platform: 'browser'});
try {
  const file = join(publicDir, fixtureOutput(tenantTheme));
  await mkdir(dirname(file), {recursive: true});
  await themeBundle.write({file, format: 'iife', name: 'VF_TENANT_THEME', exports: 'default'});
} finally {
  await themeBundle.close();
}

await Promise.all(
  [
    ui + '/storefront.css',
    ui + '/styles.css',
    'src/storefront/delivery/components/LocationPicker/LocationPicker.css',
    'src/storefront/cart/components/LineItem/LineItem.css',
    'src/storefront/pricing/components/OrderSummary/OrderSummary.css',
    'src/storefront/orders/tracking/components/OrderTimeline/OrderTimeline.css',
    'src/storefront/checkout/components/PaymentCard/PaymentCard.css',
    'src/storefront/checkout/components/PaymentStatus/PaymentStatus.css',
    'src/storefront/pricing/components/PromoCodeField/PromoCodeField.css',
    'src/storefront/customer/account/components/AddressCard/AddressCard.css',
    'src/storefront/customer/account/components/ReminderRow/ReminderRow.css',
    'src/storefront/customer/sign-in/components/CodeInput/CodeInput.css',
    'src/storefront/catalog/components/ProductCard/ProductCard.css',
    'src/storefront/catalog/components/CategoryCard/CategoryCard.css',
    'src/storefront/catalog/components/StockStatus/StockStatus.css',
    'src/storefront/content/journal/components/BlogCard/BlogCard.css',
    ...(await list(ui + '/tokens', '.css')),
    ...(await list(ui + '/components', '.css')),
    ...(await list(ui + '/assets/fonts', '.woff2'))
  ].map(copy)
);

const runtimeDir = join(publicDir, '_runtime');
await mkdir(runtimeDir, {recursive: true});
await Promise.all([
  writeFile(join(runtimeDir, 'tailwind.css'), await tailwindCss(root)),
  writeFile(join(runtimeDir, 'custom.css'), customCss(root))
]);

// Standalone fixture documents load Leaflet by URL outside the Next.js app.
await mkdir(leafletDir, {recursive: true});
await Promise.all(
  ['leaflet.js', 'leaflet.css'].map(file =>
    copyFile(
      new URL('dist/' + file, import.meta.resolve('leaflet/package.json')),
      join(leafletDir, file)
    )
  )
);

const fixtures = Object.fromEntries(
  await Promise.all(
    Object.entries(componentDirs).map(async ([group, directories]) => [
      '\0fixtures:' + group,
      (await Promise.all(directories.map(dir => list(dir, '.fixture.jsx', '.fixture.tsx')))).flat()
    ])
  )
);
const bundle = await rolldown({
  checks: {moduleLevelDirective: false},
  input: Object.fromEntries(
    [...entries].map(file => [fixtureOutput(file).replace(/\.jsx?$/, ''), join(root, file)])
  ),
  platform: 'browser',
  transform: {
    define: {
      'process.env.NODE_ENV': '"development"',
      'process.env.NEXT_PUBLIC_VF_STOREFRONT_LOCALES':
        JSON.stringify(process.env.NEXT_PUBLIC_VF_STOREFRONT_LOCALES) ?? 'undefined',
      'process.env.NEXT_PUBLIC_VF_STOREFRONT_DEFAULT_LOCALE':
        JSON.stringify(process.env.NEXT_PUBLIC_VF_STOREFRONT_DEFAULT_LOCALE) ?? 'undefined'
    }
  },
  plugins: [
    {
      name: 'component-fixtures',
      resolveId(id) {
        if (id.startsWith('fixtures:')) return '\0' + id;
      },
      load(id) {
        if (!Object.hasOwn(fixtures, id)) return;
        return (
          'export default {' +
          fixtures[id]
            .map(
              file =>
                JSON.stringify(file) + ': () => import(' + JSON.stringify(join(root, file)) + ')'
            )
            .join(',') +
          '}'
        );
      }
    }
  ]
});
try {
  await bundle.write({
    dir: publicDir,
    format: 'esm',
    chunkFileNames: '_fixture-chunks/[name]-[hash].js'
  });
} finally {
  await bundle.close();
}
