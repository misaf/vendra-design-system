import assert from 'node:assert/strict';
import path from 'node:path';
import {test} from 'node:test';
import React from 'react';
import {renderToString} from 'react-dom/server';
import {loadDesignSystem} from './load-design-system.mjs';

const entry = path.resolve(import.meta.dirname, '../e2e/fixtures/hydration-components.js');
const {FilterBar, VendraProvider} = await loadDesignSystem(entry);
const render = (locale, messages, filters = [{label: 'Stock', onRemove() {}}]) =>
  renderToString(
    React.createElement(
      VendraProvider,
      {locale, messages},
      React.createElement(FilterBar, {filters, onClearAll() {}})
    )
  );

test('shop FilterBar server-render preserves localized remove controls and empty state', () => {
  const english = render('en-US');
  const persian = render('fa-IR');
  assert.match(english, /aria-label="Active filters"/);
  assert.match(english, /aria-label="Remove Stock"/);
  assert.match(english, />Clear all</);
  assert.match(persian, /aria-label="فیلترهای فعال"/);
  assert.match(persian, /aria-label="حذف Stock"/);
  assert.match(persian, />پاک کردن همه</);
  for (const html of [english, persian]) assert.doesNotMatch(html, /aria-pressed/);
  assert.match(
    render('en-US', {en: {FilterBar: {remove: 'Delete {label}'}}}),
    /aria-label="Delete Stock"/
  );
  assert.equal(render('en-US', undefined, []), '');
});
