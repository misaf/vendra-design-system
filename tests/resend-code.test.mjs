import assert from 'node:assert/strict';
import path from 'node:path';
import {test} from 'node:test';
import React from 'react';
import {renderToString} from 'react-dom/server';
import {loadDesignSystem} from './load-design-system.mjs';

// Keep feature-owned ResendCode under the same server-render verification after the ownership move.
const entry = path.resolve(import.meta.dirname, '../e2e/fixtures/hydration-components.js');
const {ResendCode, VendraProvider} = await loadDesignSystem(entry);
const render = (locale, messages) =>
  renderToString(
    React.createElement(
      VendraProvider,
      {locale, messages},
      React.createElement(ResendCode, {seconds: 90})
    )
  );

test('sign-in resend server-render preserves bilingual countdown and quiet status', () => {
  const english = render('en-US');
  const persian = render('fa-IR');
  assert.match(english, /You can ask for a new code in 1:30\./);
  assert.match(persian, /تا ⁦۱:۳۰⁩ دیگر می‌توانید کد تازه بخواهید\./);
  for (const html of [english, persian]) {
    assert.match(html, /role="status" class="ag-sr-only"><\/span>/);
    assert.doesNotMatch(html, /<button/);
  }
  assert.match(render('en-US', {en: {ResendCode: {wait: 'Wait {time}'}}}), /Wait 1:30/);
});
