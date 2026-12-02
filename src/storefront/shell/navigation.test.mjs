import assert from 'node:assert/strict';
import {test} from 'node:test';
import {VF_STORE} from '../store/store-config.js';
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
