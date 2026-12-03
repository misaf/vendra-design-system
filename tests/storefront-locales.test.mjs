import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  defineLocaleSettings,
  localize,
  storefrontLocale
} from '../src/storefront/store/locale-settings.js';
import {routeHead} from '../src/app/_routing/route-head.mjs';
import {vfReadRoute, vfRouteUrl} from '../src/storefront/shell/routing.js';

test('locale settings preserve switch order and require an enabled default', () => {
  const settings = defineLocaleSettings({
    languages: ['en', 'FA', 'ar', 'ar-eg'],
    defaultLanguage: 'fa'
  });
  assert.deepEqual(settings, {
    languages: ['en', 'fa', 'ar', 'ar-EG'],
    defaultLanguage: 'fa'
  });
  assert.throws(
    () => defineLocaleSettings({languages: ['en', 'EN'], defaultLanguage: 'en'}),
    /unique/
  );
  assert.throws(() => defineLocaleSettings({languages: ['en'], defaultLanguage: 'fa'}), /enabled/);
  assert.throws(
    () => defineLocaleSettings({languages: ['en', 'pt'], defaultLanguage: 'en'}),
    /Unsupported/
  );
  assert.equal(storefrontLocale('ar-EG').digits, 'arab');
  assert.equal(storefrontLocale('ar-EG').dir, 'rtl');
  assert.equal(storefrontLocale('ar-EG').tag, 'ar-EG');
});

test('locale messages try the exact tag, base language, and configured default', () => {
  const text = {en: 'Bag', fa: 'سبد', ar: 'السلة', 'ar-EG': 'عربة التسوق'};
  assert.equal(localize(text, 'AR-eg', 'fa'), 'عربة التسوق');
  assert.equal(localize(text, 'ar-AE', 'fa'), 'السلة');
  assert.equal(localize(text, 'fr', 'fa-IR'), 'سبد');
  assert.equal(localize({en: 'Bag'}, 'ar-EG', 'fa'), 'Bag');
});

test('tenant settings drive the product route and canonical alternates without mutating defaults', () => {
  const first = defineLocaleSettings({languages: ['en', 'fa', 'ar-EG'], defaultLanguage: 'fa'});
  const second = defineLocaleSettings({languages: ['en'], defaultLanguage: 'en'});
  const path = '/ar-EG/product/VF-7K2M4Q/';
  assert.equal(vfReadRoute(path, first).lang, 'ar-EG');
  assert.equal(vfReadRoute(path, second).lang, 'en');
  assert.equal(vfRouteUrl(vfReadRoute(path, first)), path);
  const {tags, route} = routeHead(path.slice(1), {localeSettings: first});
  assert.equal(route.lang, 'ar-EG');
  assert.equal(tags.links.find(link => link.rel === 'canonical').href, path);
  assert.equal(
    tags.links.find(link => link.hreflang === 'x-default').href,
    '/fa/product/VF-7K2M4Q/'
  );
});
