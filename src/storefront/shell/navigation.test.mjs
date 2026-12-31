import assert from 'node:assert/strict';
import {test} from 'node:test';
import {vfServerRender} from '../../platform/browser/environment.js';
import {VF_LOCALES, VF_STORE} from '../store/store-config.js';
import {vfShellNavigation} from './navigation.js';

test('shell language options follow the configured order and labels', t => {
  const {languages} = VF_STORE;
  t.after(() => (VF_STORE.languages = languages));
  VF_STORE.languages = ['fa', 'en'];
  const picks = [];
  const shell = vfShellNavigation({lang: 'en', setLang: lang => picks.push(lang)}, 'shop');

  assert.equal(shell.hasLang, true);
  assert.deepEqual(shell.langOpts, [
    {id: 'fa', label: 'فا'},
    {id: 'en', label: 'EN'}
  ]);
  assert.equal(shell.otherLang.lang, 'fa');
  assert.equal(shell.otherLang.name, 'فا، فارسی');
  shell.otherLang.pick();
  assert.deepEqual(picks, ['fa']);
});

test('a single enabled language supplies the shell fallback and hides the switch', t => {
  const {languages} = VF_STORE;
  t.after(() => (VF_STORE.languages = languages));
  VF_STORE.languages = ['fa'];
  const shell = vfShellNavigation({lang: 'en'}, 'shop');

  assert.equal(shell.lang, 'fa');
  assert.equal(shell.hasLang, false);
  assert.equal(shell.otherLang, undefined);
  assert.deepEqual(shell.langOpts, [{id: 'fa', label: 'فا'}]);
  assert.equal(shell.href.shop, '/fa/shop/');
});

test('the mobile language shortcut uses the alternate locale name or short label', t => {
  const {languages} = VF_STORE;
  t.after(() => {
    VF_STORE.languages = languages;
    delete VF_LOCALES.ar;
  });
  VF_STORE.languages = ['en', 'ar', 'fa'];
  VF_LOCALES.ar = {
    code: 'ar',
    tag: 'ar-AE',
    label: 'ع',
    dir: 'rtl',
    digits: 'arab',
    calendar: 'gregory',
    font: 'arabic'
  };
  const shortcut = () => vfShellNavigation({lang: 'en'}, 'shop').otherLang;
  assert.equal(shortcut().lang, 'ar');
  assert.equal(shortcut().name, 'ع');
  VF_LOCALES.ar.switchName = 'ع، العربية';
  assert.equal(shortcut().name, 'ع، العربية');
});

test('the footer year uses the selected locale calendar and digits', t => {
  const persian = VF_LOCALES.fa;
  vfServerRender({url: '/fa/', time: Date.parse('2026-07-14T12:00:00Z')});
  t.after(() => {
    VF_LOCALES.fa = persian;
    vfServerRender(null);
  });
  const copyright = lang => vfShellNavigation({lang}, 'home').footer.copyright;
  assert.match(copyright('en'), /^© 2026 /);
  assert.match(copyright('fa'), /^© ۱۴۰۵ /);

  VF_LOCALES.fa = {...persian, calendar: 'gregory', digits: 'arab'};
  assert.match(copyright('fa'), /^© ٢٠٢٦ /);
});

test('the footer year agrees across time zones at the Gregorian year boundary', t => {
  const previousZone = process.env.TZ;
  const persian = VF_LOCALES.fa;
  t.after(() => {
    if (previousZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousZone;
    VF_LOCALES.fa = persian;
    vfServerRender(null);
  });
  const copyright = lang => vfShellNavigation({lang}, 'home').footer.copyright;
  for (const zone of ['UTC', 'Asia/Tehran', 'America/Los_Angeles']) {
    process.env.TZ = zone;
    for (const [instant, year, localizedYear] of [
      ['2026-12-31T20:30:00Z', '2026', '۲۰۲۶'],
      ['2027-01-01T00:00:00Z', '2027', '۲۰۲۷']
    ]) {
      vfServerRender({url: '/en/', time: Date.parse(instant)});
      assert.ok(copyright('en').startsWith(`© ${year} `), `${zone} at ${instant}`);
      VF_LOCALES.fa = persian;
      assert.match(copyright('fa'), /^© ۱۴۰۵ /);
      VF_LOCALES.fa = {...persian, calendar: 'gregory', digits: 'arabext'};
      assert.ok(copyright('fa').startsWith(`© ${localizedYear} `), `${zone} at ${instant}`);
    }
  }
});

test('the header and tab use the same ungrouped bag count in the configured digits', t => {
  const shell = (lang, bagCount) => vfShellNavigation({lang, bagCount}, 'home');
  const expectCount = (values, count, label) => {
    assert.equal(values.bagCount, count);
    assert.equal(values.tabs.find(tab => tab.id === 'bag').count, count);
    assert.equal(values.bagLabel, label);
  };
  expectCount(shell('en', 0), undefined, 'Bag');
  expectCount(shell('en'), 2, 'Bag, 2 items');
  expectCount(shell('en', 1), 1, 'Bag, 1 item');
  expectCount(shell('en', 1234), 1234, 'Bag, 1234 items');
  expectCount(shell('fa', 1234), '۱۲۳۴', 'سبد، ۱۲۳۴ کالا');

  const persian = VF_LOCALES.fa;
  t.after(() => (VF_LOCALES.fa = persian));
  VF_LOCALES.fa = {...persian, digits: 'arab'};
  expectCount(shell('fa', 1234), '١٢٣٤', 'سبد، ١٢٣٤ کالا');
});

test('shell display digits preserve leading zeros, punctuation, and directional marks', t => {
  const numberText = lang => vfShellNavigation({lang}, 'home').n;
  const phone = '\u2068+98 (021) 004-5678\u2069';
  assert.equal(numberText('en')(phone), phone);
  assert.equal(numberText('fa')(phone), '\u2068+۹۸ (۰۲۱) ۰۰۴-۵۶۷۸\u2069');
  assert.equal(numberText('fa')('0007'), '۰۰۰۷');

  const persian = VF_LOCALES.fa;
  t.after(() => (VF_LOCALES.fa = persian));
  VF_LOCALES.fa = {...persian, digits: 'arab'};
  assert.equal(numberText('fa')(phone), '\u2068+٩٨ (٠٢١) ٠٠٤-٥٦٧٨\u2069');
  assert.equal(numberText('fa')(-1.25), '-١.٢٥');
});

test('shell currency and the delivery threshold use the configured number format', t => {
  const {en, fa} = VF_LOCALES;
  const {currency} = VF_STORE;
  t.after(() => {
    VF_LOCALES.en = en;
    VF_LOCALES.fa = fa;
    VF_STORE.currency = currency;
  });
  const shell = lang => vfShellNavigation({lang}, 'home');
  assert.equal(shell('en').m(1234), '1,234 Toman');
  assert.equal(shell('fa').m(1234), '۱٬۲۳۴ تومان');

  VF_LOCALES.fa = {...fa, digits: 'arab'};
  assert.equal(shell('fa').m(1234), '١٬٢٣٤ تومان');
  assert.match(shell('fa').announcement, /٥٬٠٠٠٬٠٠٠ تومان/);

  VF_LOCALES.en = {...en, tag: 'de-DE'};
  VF_STORE.currency = 'USD';
  assert.equal(shell('en').m(1230000), '$12,30');
});
