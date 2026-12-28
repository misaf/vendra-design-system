import {defineConfig} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const url = 'http://127.0.0.1:3034';
const base = process.env.VF_BASE_PATH || '';
const live = process.env.VF_TEST_LIVE === '1';
const catalog = process.env.VF_TEST_LIVE === 'catalog';
const fixturePort = 3035;
const tlsFixturePort = 3037;
const fixtureBffSecret = 'c'.repeat(64);
const redeployedUrl = 'http://127.0.0.1:3036';
const fixtureUrl = 'http://127.0.0.1:' + fixturePort;
const cwd = fileURLToPath(new URL('../../', import.meta.url));

// Customer sessions require HTTPS. Trust only the generated loopback fixture certificate.
function createFixtureCertificate() {
  const dir = mkdtempSync(join(tmpdir(), 'vendra-catalog-fixture-'));
  process.once('exit', () => rmSync(dir, {recursive: true, force: true}));
  const key = join(dir, 'key.pem');
  const cert = join(dir, 'cert.pem');
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'ec',
      '-pkeyopt',
      'ec_paramgen_curve:prime256v1',
      '-noenc',
      '-days',
      '1',
      '-subj',
      '/CN=127.0.0.1',
      '-addext',
      'subjectAltName=IP:127.0.0.1',
      '-keyout',
      key,
      '-out',
      cert
    ],
    {stdio: ['ignore', 'ignore', 'pipe']}
  );
  return {key, cert};
}

const tls = catalog ? createFixtureCertificate() : null;
const liveEnvironment = {
  VF_API_BASE: fixtureUrl + '/store',
  VF_ORIGIN: 'https://florist.example.test/',
  VF_JOURNAL_ENABLED: '1'
};
const profile = {
  name: {en: 'Rose & Garden', fa: 'باغ رز'},
  address: {locality: 'Shiraz', country: 'IR'},
  contact: {
    mobilePhone: '+989121112233',
    officePhone: '+987132221100',
    email: 'hello@flowers.example',
    hoursOpen: '09:00',
    hoursClose: '18:00',
    mapQuery: '29.59,52.58'
  },
  social: {whatsappPhone: '+989121112233', instagramUsername: 'rose_garden'}
};

export default defineConfig({
  testMatch: catalog
    ? [
        'product-lookup.spec.mjs',
        'live-journal.spec.mjs',
        'live-faq.spec.mjs',
        'live-contact.spec.mjs',
        'live-newsletter.spec.mjs',
        'storefront-profile.spec.mjs',
        'store-configuration.spec.mjs',
        'storefront-shell.spec.mjs',
        'storefront-home.spec.mjs',
        'storefront-catalog.spec.mjs',
        'storefront-product.spec.mjs',
        'storefront-content.spec.mjs',
        'storefront-customer.spec.mjs',
        'live-bag-history.spec.mjs',
        'storefront-ordering.spec.mjs',
        'storefront-orders.spec.mjs'
      ]
    : live
      ? 'localized-routes.spec.mjs'
      : ['export.spec.mjs', 'localized-routes.spec.mjs'],
  outputDir: '../test-results/next',
  use: {
    baseURL: url,
    viewport: {width: 1280, height: 900},
    timezoneId: 'Asia/Tehran',
    channel: process.env.VF_BROWSER_CHANNEL || undefined
  },
  webServer: [
    ...(catalog
      ? [
          {
            cwd,
            command: `node e2e/smoke/catalog-fixture.mjs ${fixturePort} ${tlsFixturePort}`,
            env: {
              VF_FIXTURE_TLS_CERT: tls.cert,
              VF_FIXTURE_TLS_KEY: tls.key,
              VF_BFF_SECRET: fixtureBffSecret
            },
            url: fixtureUrl,
            stderr: 'pipe'
          }
        ]
      : []),
    {
      cwd,
      command: `npm ${live || catalog ? 'start' : 'run preview:demo'} -- --port 3034 --hostname 127.0.0.1`,
      url: url + base + (catalog ? '/en/product/PRICED-en/' : '/'),
      ...(catalog
        ? {
            env: {
              ...liveEnvironment,
              VF_NEWSLETTER_ENABLED: '1',
              VF_STOREFRONT_PROFILE: JSON.stringify(profile)
            }
          }
        : live
          ? {env: {VF_API_BASE: ''}}
          : {}),
      reuseExistingServer: false
    },
    ...(catalog
      ? [
          {
            cwd,
            command: 'npm start -- --port 3036 --hostname 127.0.0.1',
            url: redeployedUrl + base + '/en/product/PRICED-en/',
            env: {
              ...liveEnvironment,
              VF_ORIGIN: 'https://rosehouse.example.test/',
              VF_API_BASE: `https://127.0.0.1:${tlsFixturePort}/store`,
              NODE_EXTRA_CA_CERTS: tls.cert,
              VF_BFF_SECRET: fixtureBffSecret,
              VF_ORDERING_ENABLED: '1',
              VF_WISHLIST_ENABLED: '1',
              VF_JOURNAL_ENABLED: '0',
              VF_NEWSLETTER_ENABLED: '0',
              VF_STOREFRONT_PROFILE: JSON.stringify({
                ...profile,
                name: {...profile.name, en: 'Rose House'},
                contact: {
                  ...profile.contact,
                  officePhone: '+987133330000',
                  email: '',
                  mapQuery: ''
                },
                social: {whatsappPhone: '', instagramUsername: ''}
              })
            },
            reuseExistingServer: false
          },
          ...[
            {port: 3038, locale: 'en', mode: 'laravel'},
            {port: 3039, locale: 'fa', mode: 'laravel'},
            {port: 3040, locale: 'fa', mode: 'demo'},
            {port: 3041, locale: 'en', mode: 'demo'}
          ].map(({port, locale, mode}) => ({
            cwd,
            command: `npm start -- --port ${port} --hostname 127.0.0.1`,
            url: `http://127.0.0.1:${port}/api/health/`,
            env: {
              ...(mode === 'laravel'
                ? {...liveEnvironment, VF_STOREFRONT_PROFILE: JSON.stringify(profile)}
                : {VF_API_BASE: '', VF_ORIGIN: ''}),
              VF_STOREFRONT_MODE: mode,
              VF_TENANT_LOCALE_SETTINGS: JSON.stringify({
                default: {defaultLocale: locale, enabledLocales: [locale], multilingual: false}
              })
            },
            reuseExistingServer: false
          })),
          ...[
            {port: 3044, locale: 'en'},
            {port: 3045, locale: 'fa'}
          ].map(({port, locale}) => ({
            cwd,
            command: `npm start -- --port ${port} --hostname 127.0.0.1`,
            url: `http://127.0.0.1:${port}/api/health/`,
            env: {
              ...liveEnvironment,
              VF_ORIGIN: 'https://rosehouse.example.test/',
              VF_API_BASE: `https://127.0.0.1:${tlsFixturePort}/store`,
              NODE_EXTRA_CA_CERTS: tls.cert,
              VF_BFF_SECRET: fixtureBffSecret,
              VF_WISHLIST_ENABLED: '1',
              VF_ORDER_HISTORY_ENABLED: '1',
              VF_JOURNAL_ENABLED: '0',
              VF_ORDERING_ENABLED: '1',
              VF_STOREFRONT_PROFILE: JSON.stringify(profile),
              VF_TENANT_LOCALE_SETTINGS: JSON.stringify({
                default: {defaultLocale: locale, enabledLocales: [locale], multilingual: false}
              })
            },
            reuseExistingServer: false
          })),
          {
            cwd,
            command: 'npm start -- --port 3043 --hostname 127.0.0.1',
            url: 'http://127.0.0.1:3043/api/health/',
            env: {
              ...liveEnvironment,
              VF_ORIGIN: 'https://empty.example.test/',
              VF_STOREFRONT_PROFILE: '',
              VF_JOURNAL_ENABLED: '0',
              VF_NEWSLETTER_ENABLED: '0',
              VF_ORDERING_ENABLED: '0',
              VF_WISHLIST_ENABLED: '0'
            },
            reuseExistingServer: false
          },
          {
            cwd,
            command: 'npm start -- --port 3042 --hostname 127.0.0.1',
            url: 'http://127.0.0.1:3042/api/health/',
            env: {VF_STOREFRONT_MODE: 'laravel', VF_API_BASE: '', VF_ORIGIN: ''},
            reuseExistingServer: false
          }
        ]
      : [])
  ]
});
