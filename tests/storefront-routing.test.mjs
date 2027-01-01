import assert from 'node:assert/strict';
import {test} from 'node:test';
import {routeHead} from '../src/app/_routing/route-head.mjs';
import {vfServerRender} from '../src/platform/browser/environment.js';
import {vfInApp, vfReadRoute, vfRouteUrl} from '../src/storefront/shell/routing.js';
import {VF_STORE, vfDefaultLanguage} from '../src/storefront/store/store-config.js';
import {storefrontRoutes, storefrontSitemap} from '../tools/build/routes.mjs';

const origin = 'https://shop.example';
const base = '/vendra-design-system/';
const cases = [
  ['index.html', ''],
  [
    'fa/shop/boxes/?page=2&sort=high&filters=roses,ready,roses,unknown&stock=1&min=100000&max=500000&occasion=birthday&date=2028-02-29&demo=loading',
    'fa/shop/boxes/?demo=loading&min=100000&max=500000&stock=1&sort=high&filters=ready%2Croses&occasion=birthday&date=2028-02-29&page=2'
  ],
  ['en/shop/?date=2027-02-29&page=001&sort=featured', 'en/shop/'],
  ['en/product/VF-7K2M4Q/?date=2026-02-31', 'en/product/VF-7K2M4Q/'],
  [
    'en/product/ivory/?qty=2&size=generous&addons=invalid&date=2028-02-29',
    'en/product/VF-7K2M4Q/?date=2028-02-29&qty=2&size=generous'
  ],
  ['en/journal/care/', 'en/journal/bouquet-last-longer/'],
  ['en/journal/?page=2', 'en/journal/?page=2'],
  ['en/moment/123/', 'en/moment/123/'],
  ['en/track/VB-10491/', 'en/track/VB-10491/'],
  ['fa/search/?q=گل%20%20', 'fa/search/?q=%DA%AF%D9%84++'],
  ['fa/bag/?lines=VF-7K2M4Q.2&step=delivery', 'fa/bag/?step=delivery&lines=VF-7K2M4Q.2'],
  ['en/saved/?ids=VF-7K2M4Q,VF-ABC123', 'en/saved/?ids=VF-7K2M4Q%2CVF-ABC123'],
  ['fa/signin/?next=delivery', 'fa/signin/?next=delivery'],
  ['en/account/?next=checkout&tab=balance', 'en/account/?tab=balance&next=checkout'],
  [
    'en/checkout/?result=paid&order=VB-10491&payment=return',
    'en/checkout/?payment=return&order=VB-10491&result=paid'
  ],
  [
    'en/checkout/?payment=return&order=VB-10491',
    'en/checkout/?payment=return&order=VB-10491&result=pending'
  ]
];

test('storefront URLs round trip at the root and under the export base', () => {
  for (const prefix of ['/', base]) {
    vfServerRender({url: prefix + 'en/', base: prefix, origin});
    try {
      for (const [address, expected] of cases) {
        const route = vfReadRoute(prefix + address);
        const formatted = vfRouteUrl(route);
        assert.equal(formatted, prefix + expected, address);
        assert.deepEqual(vfReadRoute(origin + formatted), route, address);
      }
      assert.equal(vfInApp('shop/boxes/'), true);
      assert.equal(vfInApp('https://other.example' + prefix + 'en/'), false);
      assert.equal(vfInApp(prefix + 'en/file.txt'), false);
      assert.equal(vfReadRoute(prefix + 'fa/moment/abc/').view, 'notfound');
      assert.equal(vfReadRoute(prefix + 'fa/product/').lang, 'fa');
      assert.equal(vfReadRoute(prefix + 'fa/product/').view, 'notfound');
      assert.equal(vfReadRoute(prefix + 'en/policy/privacy/extra/').view, 'notfound');
    } finally {
      vfServerRender(null);
    }
  }
});

test('switching languages preserves the selected live tracking order', () => {
  const route = vfReadRoute('/en/track/?order=42', undefined, true);
  const translated = vfRouteUrl({...route, lang: 'fa'});
  assert.equal(translated, '/fa/track/?order=42');
  assert.equal(
    vfRouteUrl({...vfReadRoute(translated, undefined, true), lang: 'en'}),
    '/en/track/?order=42'
  );

  const ambiguous = vfReadRoute('/en/track/?order=42&order=43', undefined, true);
  assert.equal(vfRouteUrl({...ambiguous, lang: 'fa'}), '/fa/track/?order=');
  assert.equal(vfRouteUrl(vfReadRoute('/en/track/', undefined, true)), '/en/track/');
  assert.equal(vfRouteUrl(vfReadRoute('/en/track/VB-10491/?order=42')), '/en/track/VB-10491/');
});

test('shop route ignores invalid price bounds and retains the stock filter', () => {
  const {min, max, stock} = vfReadRoute('/fa/shop/?min=NaN&max=-5&stock=1');
  assert.equal(min, 0);
  assert.equal(max, 0);
  assert.equal(stock, true);
});

test('product routes replace invalid quantities with one and omit them from the URL', () => {
  for (const lang of ['en', 'fa']) {
    const path = `/${lang}/product/VF-7K2M4Q/`;
    for (const qty of ['-1', 'Infinity', '0', '01', '1.5', '100']) {
      const route = vfReadRoute(path + '?qty=' + qty);
      assert.equal(route.qty, 1, qty);
      assert.equal(vfRouteUrl(route), path, qty);
    }
  }
});

test('shared quote routes canonicalize extras and use the catalog size fallback', () => {
  for (const lang of ['en', 'fa']) {
    const sized = `/${lang}/product/VF-7K2M4Q/`;
    const route = vfReadRoute(sized + '?size=classic&addons=vase,card,vase');
    assert.equal(route.size, 'classic');
    assert.deepEqual(route.addons, ['card', 'vase']);
    assert.deepEqual(vfReadRoute(vfRouteUrl(route)), route);

    const invalid = vfReadRoute(sized + '?size=huge&addons=unknown');
    assert.equal(invalid.size, 'petite');
    assert.deepEqual(invalid.addons, []);

    const unsized = vfReadRoute(`/${lang}/product/VF-8RD5WN/?size=huge&addons=vase,unknown`);
    assert.equal(unsized.size, null);
    assert.deepEqual(unsized.addons, []);
  }
});

test('account balance routes accept only checkout as the return destination', () => {
  for (const lang of ['en', 'fa']) {
    const path = `/${lang}/account/?tab=balance`;
    const returning = vfReadRoute(path + '&next=checkout');
    assert.equal(returning.next, 'checkout');
    assert.equal(vfRouteUrl(returning), path + '&next=checkout');
    const external = vfReadRoute(path + '&next=https://example.com');
    assert.equal(external.next, undefined);
    assert.equal(vfRouteUrl(external), path);
  }
});

test('route parsing respects the languages and features offered by the store', () => {
  const {features, languages} = VF_STORE;
  vfServerRender({url: base + 'fa/', base, origin});
  try {
    VF_STORE.languages = ['en'];
    VF_STORE.features = features.filter(
      feature => !['journal', 'weddings', 'sameDay', 'reminders'].includes(feature)
    );
    assert.equal(vfReadRoute(base + 'fa/').lang, 'en');
    assert.equal(vfReadRoute(base + 'fa/journal/care/').view, 'notfound');
    assert.equal(vfReadRoute(base + 'fa/weddings/').view, 'notfound');
    assert.deepEqual(vfReadRoute(base + 'fa/shop/?filters=same,roses').filters, ['roses']);
    assert.equal(vfReadRoute(base + 'fa/account/?tab=reminders').tab, undefined);
    assert.ok(storefrontRoutes().every(({path}) => !/^en\/(journal|weddings)\//.test(path)));
  } finally {
    VF_STORE.features = features;
    VF_STORE.languages = languages;
    vfServerRender(null);
  }
});

test('the storefront default can be the second enabled language', () => {
  const {defaultLanguage} = VF_STORE;
  VF_STORE.defaultLanguage = 'fa';
  try {
    assert.equal(vfDefaultLanguage(), 'fa');
    assert.deepEqual(
      storefrontRoutes()
        .filter(({page}) => !page)
        .map(({lang}) => lang),
      ['en', 'fa']
    );
    assert.equal(
      routeHead('', {base, origin}).tags.links.find(link => link.rel === 'canonical')?.href,
      origin + base + 'fa/'
    );
    assert.equal(
      routeHead('en/shop/', {base, origin}).tags.links.find(link => link.hreflang === 'x-default')
        ?.href,
      origin + base + 'fa/shop/'
    );
    vfServerRender({url: base, base, origin});
    assert.ok(
      storefrontSitemap(origin).includes(
        'hreflang="x-default" href="' + origin + base + 'fa/shop/"'
      )
    );
  } finally {
    VF_STORE.defaultLanguage = defaultLanguage;
    vfServerRender(null);
  }
});

test('the export manifest and canonical metadata share the same paths under the base', () => {
  const rootRoutes = storefrontRoutes();
  vfServerRender({url: base, base, origin});
  try {
    assert.deepEqual(storefrontRoutes(), rootRoutes);
  } finally {
    vfServerRender(null);
  }
  for (const {path, indexed} of rootRoutes) {
    if (!indexed) continue;
    const {tags} = routeHead(path, {base, origin});
    assert.equal(tags.links.find(link => link.rel === 'canonical')?.href, origin + base + path);
  }
});

test('live shop price routes preserve exact minor-unit bounds, order, stock and page', () => {
  for (const lang of ['en', 'fa']) {
    const path = `/${lang}/shop/?min=0&max=12500&stock=1&sort=high&page=2`;
    const route = vfReadRoute(path, undefined, true);
    assert.equal(vfRouteUrl(route), path);
    assert.equal(route.min, 0);
    assert.equal(route.max, 12500);
    const invalid = vfReadRoute(`/${lang}/shop/?min=7&max=3&sort=low&stock=1`, undefined, true);
    assert.equal(vfRouteUrl(invalid), `/${lang}/shop/?stock=1&sort=low`);
    const overflow = vfReadRoute(`/${lang}/shop/?min=9007199254740992&max=1.5`, undefined, true);
    assert.equal(vfRouteUrl(overflow), `/${lang}/shop/`);
  }
});
