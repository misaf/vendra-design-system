import assert from 'node:assert/strict';
import {loadPage} from './page-script.mjs';

// Recovery states are real navigation, and form errors retain a usable draft.
for (const lang of ['en', 'fa']) {
  const {logic: track} = loadPage('track', {lang, store: {saved: [], lastOrder: null}});
  assert.equal(track.renderVals().noOrder, true);
  const {logic: unknown} = loadPage('track', {
    lang,
    routeInfo: {view: 'track', id: 'wrong'},
    store: {
      saved: [],
      lastOrder: {
        id: 'VN-demo',
        status: 'received',
        lines: [],
        delivery: {
          zone: 'central',
          slot: '12',
          name: 'Demo',
          phone: '09120000000',
          address: 'Demo road'
        },
        totals: {sub: 0, fee: 0, total: 0},
        last4: '1234'
      }
    }
  });
  assert.equal(unknown.renderVals().noOrder, true);
  const {logic: saved} = loadPage('saved', {lang, store: {saved: []}});
  assert.equal(saved.renderVals().noItems, true);
  assert.ok(saved.renderVals().href.shop.endsWith('/shop/'));
  assert.equal(saved.renderVals().restore, undefined);
  const {logic: search} = loadPage('search', {lang});
  search.renderVals().setQ('no-such-flower');
  assert.equal(search.renderVals().noResults, true);
  search.renderVals().clearSearch();
  assert.equal(search.renderVals().empty, true);
  const {logic: contact} = loadPage('contact', {lang});
  contact.renderVals().setMsg('Demo message');
  await contact.renderVals().send();
  assert.equal(contact.renderVals().sent, false, 'a reply needs a mobile or an email');
  assert.ok(contact.renderVals().phoneErr);
  contact.renderVals().setEmail('bad');
  await contact.renderVals().send();
  assert.ok(contact.renderVals().emailErr);
  assert.equal(contact.renderVals().phoneErr, undefined);
  contact.renderVals().setEmail('');
  contact.renderVals().setPhone('0912 123 4567');
  await contact.renderVals().send();
  assert.equal(contact.renderVals().sent, true);
  contact.renderVals().editMessage();
  assert.equal(contact.renderVals().sent, false);
  assert.equal(contact.renderVals().msg, 'Demo message');
  const {logic: wedding} = loadPage('weddings', {lang});
  wedding.renderVals().setName('Demo');
  wedding.renderVals().setPhone('1234567890');
  await wedding.renderVals().send();
  assert.ok(wedding.renderVals().phoneErr);
  assert.equal(wedding.renderVals().sent, false);
  wedding.renderVals().setPhone('۰۹۱۲۰۰۰۰۰۰۰');
  await wedding.renderVals().send();
  assert.equal(wedding.renderVals().sent, true);
}
console.log(
  'Passed missing-order recovery, saved/search recovery, editable success states and mobile validation in both languages.'
);
