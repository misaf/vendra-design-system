import assert from 'node:assert/strict';
import {test} from 'node:test';
import {vfBagLine} from '../cart/cart-lines.js';
import {vfProduct} from '../catalog/catalog.js';
import {vfOrderMessage} from './order-message.js';

test('a configured card accompanies bilingual WhatsApp order details', () => {
  const line = {
    ...vfBagLine(vfProduct('VF-7K2M4Q'), 'classic', ['card']),
    card: 'A personal card message'
  };
  const delivery = {
    name: 'Recipient Test',
    phone: '09120000000',
    sender: 'Sender Test',
    senderPhone: '09121111111',
    address: 'Test street 12',
    zone: 'central',
    date: '2026-10-20',
    slot: '12',
    location: {lat: 35.8352, lng: 50.975}
  };
  for (const [lang, month] of [
    ['en', 'October'],
    ['fa', 'مهر']
  ]) {
    const message = vfOrderMessage([line], delivery, line.unit, lang);
    for (const detail of [
      line.token,
      delivery.name,
      delivery.phone,
      delivery.sender,
      delivery.senderPhone,
      delivery.address,
      line.card,
      month,
      '35.8352'
    ]) {
      assert.ok(message.includes(detail), `${lang}: ${detail}`);
    }
  }
});
