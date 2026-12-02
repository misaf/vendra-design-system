import assert from 'node:assert/strict';
import test from 'node:test';
import {VF_LOCALES} from '../src/storefront/store/store-config.js';
import {routeFolders} from './storefront-sources.mjs';

// Compare nested labels and every list item; localized values may differ.
function copyShape(value, path = 'copy') {
  const kind = Array.isArray(value)
    ? 'array'
    : value !== null && typeof value === 'object'
      ? 'object'
      : 'value';
  const shape = [path + ':' + kind];
  if (kind === 'object' || kind === 'array') {
    for (const key of Object.keys(value).sort())
      shape.push(...copyShape(value[key], path + '.' + key));
  }
  return shape;
}
assert.notDeepEqual(
  copyShape({labels: {validation: {required: 'Required'}}}),
  copyShape({labels: {validation: {}}}),
  'Missing nested validation copy must be detected'
);
assert.notDeepEqual(
  copyShape({items: [{title: 'Title', body: 'Body'}]}),
  copyShape({items: [{title: 'Title'}]}),
  'Missing labels inside lists must be detected'
);
assert.notDeepEqual(
  copyShape({label: 'Text'}),
  copyShape({label: {text: 'Text'}}),
  'Object versus leaf mismatches must be detected'
);
const languages = Object.keys(VF_LOCALES);
assert.ok(languages.length >= 2, 'VF_LOCALES lists the storefront languages');

for (const [name, folder] of Object.entries(routeFolders)) {
  test(name + ' copy has the same structure in every configured language', async () => {
    const {vfCopy} = await import('../' + folder + '/copy.js');
    const copyFor = lang =>
      vfCopy({
        lang,
        fa: lang === 'fa',
        m: String,
        n: String,
        t: {brand: 'Demo', address: 'Demo'}
      });
    const english = copyShape(copyFor('en'));
    for (const lang of languages) {
      const copy = copyFor(lang);
      assert.ok(copy, name + ' copy covers ' + lang);
      assert.deepEqual(copyShape(copy), english, name + ' ' + lang + ' must match English');
    }
  });
}
