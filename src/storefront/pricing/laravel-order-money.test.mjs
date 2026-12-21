import assert from 'node:assert/strict';
import test from 'node:test';
import {formatLaravelOrderMoney} from './laravel-order-money.js';

const settings = {languages: ['en', 'fa'], defaultLanguage: 'en'};

test('uses Laravel minor units for Iranian rial in both storefront languages', () => {
  const amount = 1334500;
  assert.equal(formatLaravelOrderMoney(amount, 'IRR', 'en', settings), 'IRR\u00a013,345');
  assert.match(formatLaravelOrderMoney(amount, 'IRR', 'fa', settings), /۱۳٬۳۴۵/);
  assert.equal(formatLaravelOrderMoney(1334525, 'IRR', 'en', settings), 'IRR\u00a013,345.25');
});

test('formats whole Toman and the usual minor units of other currencies', () => {
  assert.equal(formatLaravelOrderMoney(1334500, 'IRT', 'en', settings), '1,334,500 Toman');
  assert.equal(formatLaravelOrderMoney(1334500, 'IRT', 'fa', settings), '۱٬۳۳۴٬۵۰۰ تومان');
  assert.equal(formatLaravelOrderMoney(12345, 'USD', 'en', settings), '$123.45');
  assert.equal(formatLaravelOrderMoney(12345, 'JPY', 'en', settings), '¥12,345');
  assert.equal(formatLaravelOrderMoney(12345, 'KWD', 'en', settings), 'KWD\u00a012.345');
});
