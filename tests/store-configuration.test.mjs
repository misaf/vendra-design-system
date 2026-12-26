import assert from 'node:assert/strict';
import test from 'node:test';
import {createDemoStoreConfigurationProvider} from '../src/demo/store-configuration.ts';
import {createLaravelStoreConfigurationProvider} from '../src/platform/server/configuration/laravel-provider.ts';
import {deploymentMode} from '../src/platform/server/configuration/deployment-mode.ts';
import {publicProfile} from '../src/storefront/store/configuration-validation.ts';
import {profileName} from '../src/storefront/store/profile-presentation.ts';
import {vfShellNavigation} from '../src/storefront/shell/navigation.js';
import {storefrontLocale} from '../src/storefront/store/locale-settings.js';

const wireProfile = {
  name: {en: 'Garden', fa: 'باغ'},
  address: {locality: 'Shiraz', country: 'IR'},
  contact: {mobilePhone: '123', email: 'shop@example.test'},
  social: {instagramUsername: 'garden'}
};
const profile = {
  name: wireProfile.name,
  locality: 'Shiraz',
  country: 'IR',
  mobilePhone: '123',
  officePhone: '',
  email: 'shop@example.test',
  hoursOpen: '',
  hoursClose: '',
  mapQuery: '',
  whatsappPhone: '',
  telegramUsername: '',
  instagramUsername: 'garden'
};

for (const [defaultLocale, enabledLocales] of [
  ['en', ['en']],
  ['fa', ['fa']],
  ['fa', ['fa', 'en']]
]) {
  const localization = {defaultLocale, enabledLocales, multilingual: enabledLocales.length > 1};
  const providers = [
    createDemoStoreConfigurationProvider({store: 'garden', profile, localization}),
    createLaravelStoreConfigurationProvider({
      store: 'garden',
      profile: JSON.stringify({...wireProfile, secret: 'private'}),
      locales: JSON.stringify({garden: localization}),
      legacyLocales: {languages: ['en', 'fa'], defaultLanguage: 'en'}
    })
  ];
  test('both providers conform for ' + enabledLocales.join(','), () => {
    for (const [index, provider] of providers.entries()) {
      const result = provider.read('garden');
      assert.deepEqual(result, {
        profile: {kind: 'ready', value: profile},
        localization: {kind: 'ready', value: localization}
      });
      const settings = {languages: enabledLocales, defaultLanguage: defaultLocale};
      const model = vfShellNavigation(
        {
          lang: defaultLocale,
          localeSettings: settings,
          profile: result.profile.value,
          live: index === 1
        },
        'shop'
      );
      assert.equal(model.t.brand, profile.name[defaultLocale]);
      assert.equal(model.hasLang, enabledLocales.length > 1);
      assert.equal(
        storefrontLocale(result.localization.value.defaultLocale).dir,
        defaultLocale === 'fa' ? 'rtl' : 'ltr'
      );
    }
  });
}

test('legacy storefront remains bilingual and scoped overrides do not mutate it', () => {
  const snapshot = {
    profile: '{}',
    legacyLocales: {languages: ['en', 'fa'], defaultLanguage: 'en'},
    locales: JSON.stringify({garden: {languages: ['fa'], defaultLanguage: 'fa'}})
  };
  const provider = createLaravelStoreConfigurationProvider({store: 'garden', ...snapshot});
  const other = createLaravelStoreConfigurationProvider({store: 'another', ...snapshot});
  assert.equal(provider.read('garden').localization.value.multilingual, false);
  assert.deepEqual(provider.read('another'), {
    profile: {kind: 'unauthorized'},
    localization: {kind: 'unauthorized'}
  });
  assert.deepEqual(other.read('another').localization.value, {
    enabledLocales: ['en', 'fa'],
    defaultLocale: 'en',
    multilingual: true
  });
});

test('missing, cleared and malformed profile are distinct and render no demo brand', () => {
  const read = raw =>
    createLaravelStoreConfigurationProvider({
      store: 'garden',
      profile: raw,
      legacyLocales: {languages: ['en'], defaultLanguage: 'en'}
    }).read('garden').profile;
  assert.equal(read(undefined).kind, 'empty');
  assert.equal(read('{').kind, 'failed');
  assert.equal(read('[]').kind, 'failed');
  assert.equal(read('{}').kind, 'ready');
  assert.deepEqual(publicProfile(read(undefined)).name, {});
  const shell = vfShellNavigation(
    {
      lang: 'en',
      live: true,
      profile: publicProfile(read(undefined))
    },
    'shop'
  );
  assert.equal(shell.t.brand, '');
  assert.equal(shell.footer.email, '');
  assert.equal(shell.phoneHref, '');
  assert.equal(publicProfile(read('{}')).email, '');
});

test('invalid localization never silently uses legacy values', () => {
  for (const input of [
    null,
    {enabledLocales: [], defaultLocale: 'en', multilingual: false},
    {enabledLocales: ['en', 'EN'], defaultLocale: 'en', multilingual: true},
    {enabledLocales: ['en'], defaultLocale: 'fa', multilingual: false},
    {enabledLocales: ['fa'], defaultLocale: 'fa', multilingual: true},
    {enabledLocales: ['fr'], defaultLocale: 'fr', multilingual: false}
  ]) {
    const {localization} = createLaravelStoreConfigurationProvider({
      store: 'garden',
      locales: JSON.stringify({garden: input}),
      legacyLocales: {languages: ['en', 'fa'], defaultLanguage: 'en'}
    }).read('garden');
    assert.deepEqual(localization, {kind: 'failed', reason: 'invalid'});
  }
});

test('explicit or inferred live deployments never become demo on invalid configuration', () => {
  const origin = 'https://garden.example.test';
  const apiBase = 'https://api.example.test/store';
  assert.deepEqual(deploymentMode({exported: true, mode: 'laravel', origin}), {kind: 'demo'});
  assert.deepEqual(deploymentMode({exported: false}), {kind: 'demo'});
  assert.deepEqual(deploymentMode({exported: false, origin, apiBase}), {kind: 'laravel', apiBase});
  assert.deepEqual(
    deploymentMode({exported: false, origin, apiBase: ' ', legacyApiBase: apiBase}),
    {kind: 'laravel', apiBase}
  );
  for (const config of [
    {mode: 'laravel'},
    {liveHint: true},
    {legacyApiBase: apiBase},
    {origin},
    {apiBase},
    {origin, apiBase: 'file:///tmp/api'},
    {origin, apiBase: 'https://user:password@api.example.test'},
    {origin: 'invalid', apiBase},
    {mode: 'demo', apiBase, origin}
  ])
    assert.throws(() => deploymentMode({exported: false, ...config}));
});

test('profile presentation never substitutes an unavailable locale in single-language mode', () => {
  const enOnly = {...profile, name: {en: 'Garden'}};
  assert.equal(profileName(enOnly, 'fa', {languages: ['fa'], defaultLanguage: 'fa'}), '');
  assert.equal(profileName(profile, 'fa', {languages: ['fa'], defaultLanguage: 'fa'}), 'باغ');
});
