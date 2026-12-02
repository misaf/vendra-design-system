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
  const shell = vfShellNavigation({props: {lang: 'en', setLang: lang => picks.push(lang)}}, 'shop');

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
  const shell = vfShellNavigation({props: {lang: 'en'}}, 'shop');

  assert.equal(shell.lang, 'fa');
  assert.equal(shell.hasLang, false);
  assert.equal(shell.otherLang, undefined);
  assert.deepEqual(shell.langOpts, [{id: 'fa', label: 'فا'}]);
  assert.equal(shell.href.shop, '/fa/shop/');
});

test('the footer year uses the selected locale calendar and digits', t => {
  const persian = VF_LOCALES.fa;
  vfServerRender({url: '/fa/', time: Date.parse('2026-07-14T12:00:00Z')});
  t.after(() => {
    VF_LOCALES.fa = persian;
    vfServerRender(null);
  });
  const copyright = lang => vfShellNavigation({props: {lang}}, 'home').footer.copyright;
  assert.match(copyright('en'), /^© 2026 /);
  assert.match(copyright('fa'), /^© ۱۴۰۵ /);

  VF_LOCALES.fa = {...persian, calendar: 'gregory', digits: 'arab'};
  assert.match(copyright('fa'), /^© ٢٠٢٦ /);
});
