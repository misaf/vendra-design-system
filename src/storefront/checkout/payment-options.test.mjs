import assert from 'node:assert/strict';
import {test} from 'node:test';
import {defaultPaymentMethod, paymentOptions} from './payment-options.js';

test('payment options keep store order and fall back when the selected method is unavailable', () => {
  const methods = [{id: 'cod', zones: ['central']}, {id: 'paypal'}, {id: 'wallet'}, {id: 'online'}];
  const options = paymentOptions(methods, {zone: 'tehran', balance: 100, total: 500});

  assert.deepEqual(
    options.map(option => [option.id, option.available, option.reason]),
    [
      ['cod', false, 'zone'],
      ['wallet', false, 'balance'],
      ['online', true, undefined]
    ]
  );
  assert.equal(defaultPaymentMethod(options, 'cod'), 'online');
});
