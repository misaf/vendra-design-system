import assert from 'node:assert/strict';
import test from 'node:test';
import {createDemoShellProvider} from '../src/demo/shell-provider.ts';
import {createPublicShellProvider} from '../src/storefront/shell/public-shell-provider.ts';
import {sampleShellConfiguration} from '../src/storefront/shell/sample-shell-configuration.ts';
import {navigationDestinations} from '../src/storefront/shell/navigation-settings.ts';
import {vfShellNavigation} from '../src/storefront/shell/navigation.js';
import {publicProfile} from '../src/storefront/store/configuration-validation.ts';
import {disabledLocalePath} from '../src/platform/locale/disabled-locale.ts';

const settings = {languages: ['en', 'fa'], defaultLanguage: 'en'};
const profile = {...publicProfile({kind: 'empty'}), name: {en: 'Garden', fa: 'باغ'}};
const capabilities = {
  journal: true,
  newsletter: false,
  account: true,
  saved: true,
  ordering: true,
  tracking: true
};
const category = {name: {en: 'Garden roses', fa: 'رز باغی'}, slug: {en: 'roses', fa: 'رز'}};
const seal = {
  kind: 'enamad',
  verificationUrl: 'https://enamad.example.test/1',
  imageUrl: 'https://enamad.example.test/seal.png'
};
const provider = (overrides = {}) =>
  createPublicShellProvider({
    settings,
    profile,
    capabilities,
    readCategories: async () => [category, {...category, active: false}],
    readSeals: async () => ({trustSeals: [seal]}),
    ...overrides
  });

test('shell providers expose a shared localized navigation contract and common view model', async () => {
  const live = await provider().read();
  const fixture = sampleShellConfiguration(settings, 'default', profile);
  const demo = await createDemoShellProvider({
    ...fixture,
    enabledRoutes: live.enabledRoutes,
    navigation: live.navigation,
    categories: {kind: 'ready', value: [category]},
    catalog: {...fixture.catalog, extendedSegments: true, allCategory: undefined}
  }).read();
  for (const [lang, text, slug] of [
    ['en', 'Garden roses', 'roses'],
    ['fa', 'رز باغی', 'رز']
  ]) {
    const values = [demo, live].map(shell =>
      vfShellNavigation({lang, localeSettings: settings, shell, bagCount: 2}, 'shop')
    );
    for (const model of values) {
      assert.equal(model.t.brand, profile.name[lang]);
      assert.equal(model.bagCount, lang === 'fa' ? '۲' : 2);
      assert.equal(model.hasLang, true);
      assert.equal(model.footer.shop[1].label, text);
      assert.equal(
        decodeURIComponent(model.footer.shop[1].href),
        '/' + lang + '/shop/' + slug + '/'
      );
    }
    assert.deepEqual(values[0].headerItems, values[1].headerItems);
    assert.deepEqual(values[0].menuItems, values[1].menuItems);
    assert.deepEqual(values[0].footer.shop, values[1].footer.shop);
  }
  assert.deepEqual(live.seals, {
    kind: 'ready',
    value: [{kind: 'enamad', href: seal.verificationUrl, image: seal.imageUrl}]
  });
});

test('missing profile, empty categories, failed reads and disabled features cannot expose sample values', async () => {
  const shell = await provider({
    profile: publicProfile({kind: 'failed', reason: 'invalid'}),
    capabilities: {
      journal: false,
      newsletter: false,
      account: false,
      saved: false,
      ordering: false,
      tracking: false
    },
    readCategories: async () => [],
    readSeals: async () => {
      throw new Error('unavailable');
    }
  }).read();
  assert.equal(shell.categories.kind, 'empty');
  assert.deepEqual(shell.seals, {kind: 'failed', reason: 'unavailable'});
  const model = vfShellNavigation({lang: 'en', localeSettings: settings, shell}, 'home');
  assert.equal(model.t.brand, '');
  assert.equal(model.phoneHref, '');
  assert.equal(model.footer.address, '');
  assert.equal(model.footer.shop.length, 1);
  assert.deepEqual(model.footer.seals, []);
  assert.equal(model.announcement, '');
  assert.equal(model.consentEnabled, false);
  assert.equal(model.href.bag, undefined);
  assert.equal(model.href.journal, undefined);
  assert.equal(model.href.account, undefined);
  assert.equal(model.href.saved, undefined);
  assert.equal(model.href.track, undefined);
  assert.equal(model.policyLinks.length, 0);
});

test('shell contracts reject malformed collections and unsafe links, and constrain configurable navigation', async () => {
  const shell = await provider({
    readCategories: async () => ({invalid: true}),
    readSeals: async () => ({
      trustSeals: [
        seal,
        {...seal, verificationUrl: 'javascript:alert(1)'},
        {...seal, imageUrl: 'https://user:pass@bad.example'},
        {
          kind: 'regional_seal',
          verificationUrl: 'https://issuer.example?ref=%2F',
          imageUrl: 'http://issuer.example/asset'
        }
      ]
    })
  }).read();
  assert.deepEqual(shell.categories, {kind: 'failed', reason: 'invalid'});
  assert.equal(shell.seals.value.length, 2);
  assert.deepEqual(shell.seals.value[1], {
    kind: 'regional_seal',
    href: 'https://issuer.example?ref=%2F',
    image: 'http://issuer.example/asset'
  });
  assert.deepEqual(
    navigationDestinations([
      {route: 'contact', label: {en: 'Get in touch'}},
      {route: 'https://untrusted.example', label: {en: 'External'}},
      {route: 'contact'},
      {route: 'shop', label: {en: 23, fa: 'فروشگاه'}}
    ]),
    [
      {route: 'contact', label: {en: 'Get in touch'}},
      {route: 'shop', label: {fa: 'فروشگاه'}}
    ]
  );
});

test('disabled locales redirect only recognized locale segments and preserve route identity', () => {
  const one = {languages: ['fa'], defaultLanguage: 'fa'};
  assert.deepEqual(disabledLocalePath('/en/product/ABC/', one), {
    locale: 'en',
    pathname: '/fa/product/ABC/'
  });
  assert.equal(disabledLocalePath('/fa/product/ABC/', one), null);
  assert.equal(disabledLocalePath('/fr/product/ABC/', one), null);
  assert.equal(disabledLocalePath('/api/health/', one), null);
});

test('configured order and labels change shared navigation without exposing disabled routes', async () => {
  const shell = await provider().read();
  const configured = {
    ...shell,
    navigation: {
      ...shell.navigation,
      header: [
        {route: 'contact', label: {en: 'Support'}},
        {route: 'weddings'},
        {route: 'shop'},
        {route: 'https://other.example'}
      ],
      footerOrder: ['help', 'shop', 'studio']
    }
  };
  const model = vfShellNavigation(
    {lang: 'en', localeSettings: settings, shell: configured},
    'shop'
  );
  assert.deepEqual(
    model.headerItems.map(item => [item.id, item.label]),
    [
      ['contact', 'Support'],
      ['shop', 'Shop']
    ]
  );
  assert.deepEqual(
    model.footerGroups.map(group => group.id),
    ['help', 'shop', 'studio']
  );
});
