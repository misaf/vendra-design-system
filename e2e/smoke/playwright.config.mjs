import {defineConfig} from '@playwright/test';
import {fileURLToPath} from 'node:url';

const url = 'http://127.0.0.1:3034';
const base = process.env.VF_BASE_PATH || '';
const live = process.env.VF_TEST_LIVE === '1';
const catalog = process.env.VF_TEST_LIVE === 'catalog';
const fixturePort = 3035;
const redeployedUrl = 'http://127.0.0.1:3036';
const fixtureUrl = 'http://127.0.0.1:' + fixturePort;
const cwd = fileURLToPath(new URL('../../', import.meta.url));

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
        'storefront-profile.spec.mjs'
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
            command: 'node e2e/smoke/catalog-fixture.mjs ' + fixturePort,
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
          }
        ]
      : [])
  ]
});
