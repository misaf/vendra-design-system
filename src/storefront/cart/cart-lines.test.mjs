import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  vfAddBagLine,
  vfAddCard,
  vfBagLine,
  vfCardMessages,
  vfLineDetail,
  vfLineHasCard,
  vfLinesFromParam,
  vfLinesParam,
  vfLineWithCard,
  vfReceiveBag,
  vfReorderBag,
  vfReorderLines,
  vfRestoreBagLine,
  vfSampleBag,
  vfSetBagLineQuantity,
  vfUndoCardAddition
} from './cart-lines.js';
import {VF_ADDONS, VF_SIZES, vfProduct} from '../catalog/catalog.js';

test('regional cart descriptions keep category, size, and add-on labels', () => {
  const box = vfProduct('VF-7K2M4Q');
  const classic = VF_SIZES.find(size => size.id === 'classic');
  const card = VF_ADDONS.find(addon => addon.id === 'card');
  const settings = {languages: ['en-GB', 'fa', 'ar-EG'], defaultLanguage: 'fa'};
  assert.equal(
    vfLineDetail(box, classic, [card], 'en-GB', settings),
    'Flower box · Classic · 20 stems · Handwritten card'
  );
  assert.equal(
    vfLineDetail(box, classic, [card], 'ar-EG', settings),
    'صندوق زهور · کلاسیک · ۲۰ شاخه · کارت دست‌نویس'
  );
});

test('restoring a bag line preserves position, configuration and subsequent changes', () => {
  const [box, orchid] = vfSampleBag();
  const edited = {...orchid, qty: 2};
  const restored = vfRestoreBagLine([edited], box, 0);
  assert.deepEqual(restored, [box, edited]);
  assert.equal(restored[0], box);

  const readded = [{...box, card: 'New message'}, edited];
  assert.equal(vfRestoreBagLine(readded, box, 0), readded);
  assert.deepEqual(vfRestoreBagLine([], orchid, 1), [orchid]);
});

test('undoing a merged card addition preserves the earlier message and unrelated edits', () => {
  const product = vfProduct('VF-7K2M4Q');
  const withCard = {...vfBagLine(product, 'petite', ['card'], 2), card: 'Keep this message'};
  const withoutCard = vfBagLine(product, 'petite', [], 1);
  const other = vfBagLine(vfProduct('VF-8RD5WN'));
  const addition = vfAddCard([withCard, withoutCard, other], withoutCard.id);
  assert.deepEqual(addition.lines, [{...withCard, qty: 3}, other]);

  const edited = {...other, qty: 3};
  const restored = vfUndoCardAddition([addition.lines[0], edited], addition.cardAddition);
  assert.deepEqual(restored, [withCard, withoutCard, edited]);
});

test('reordering legacy lines uses current catalog prices and skips unavailable products', () => {
  const lines = vfReorderLines([
    {id: 'ivory-classic-card', unit: 1, qty: 1},
    {id: 'bridal', unit: 1, qty: 1}
  ]);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].unit, 5050000);
});

test('repeat orders preserve an existing card message and overstock only when adding', () => {
  const product = vfProduct('VF-9FA2KE');
  const current = {...vfBagLine(product, null, ['card']), card: 'Current message'};
  const earlier = {...current, unit: 1, card: 'Earlier message'};
  assert.deepEqual(vfReorderBag([earlier], [current], 'add'), [{...current, qty: 2}]);
  assert.deepEqual(vfReorderBag([earlier], [current], 'replace'), [
    {...current, card: earlier.card}
  ]);

  const overstocked = {...current, qty: 99};
  assert.deepEqual(vfReorderBag([earlier], [overstocked], 'add'), [overstocked]);
});

// A bag made at the shop counter travels in a link and comes back as the same lines, priced from
// the catalog; unknown and sold-out products, bad sizes and extras the product can't take drop out.
{
  const box = vfProduct('VF-7K2M4Q'),
    orchid = vfProduct('VF-8RD5WN');
  const lines = [
    vfBagLine(box, 'classic', ['card', 'vase'], 2),
    vfBagLine(orchid, null, ['vase'], 1)
  ];
  assert.equal(vfLinesParam(lines), 'VF-7K2M4Q.classic.card+vase.2,VF-8RD5WN...1');
  assert.equal(lines[1].addons.length, 0, 'the orchid takes no vase');
  const back = vfLinesFromParam(vfLinesParam(lines));
  assert.deepEqual(
    back.map(line => [line.id, line.unit, line.qty]),
    lines.map(line => [line.id, line.unit, line.qty])
  );
  assert.equal(
    vfLinesFromParam('VF-NOPE00..card.1,VF-6MT3VY...1').length,
    0,
    'unknown and sold-out lines drop'
  );
  assert.equal(vfLinesFromParam('VF-7K2M4Q.huge..500')[0].qty, 99);
  assert.equal(
    vfLinesFromParam('VF-7K2M4Q.huge..500')[0].size,
    'petite',
    'an unknown size is the first'
  );
  assert.equal(vfLinesFromParam('<script>').length, 0);
}

// A bought handwritten card needs its message; a line without one does not.
const plain = {
  id: 'VF-9FA2KE',
  productId: 'VF-9FA2KE',
  size: null,
  addons: [],
  unit: 2200000,
  qty: 1,
  en: ['VF-9FA2KE', 'Bouquet · Garden roses · eucalyptus'],
  fa: ['VF-9FA2KE', 'دسته‌گل · رز باغی · اکالیپتوس']
};
const carded = vfLineWithCard(plain);
assert.equal(carded.id, 'VF-9FA2KE-card');
assert.equal(carded.unit, 2350000);
assert.equal(carded.en[1], 'Bouquet · Garden roses · eucalyptus · Handwritten card');
assert.ok(vfLineHasCard(carded));
assert.equal(vfLineHasCard(plain), false);
// A line saved before products had codes (named, with a slug id) comes back titled by its code.
const legacy = vfLineWithCard({
  id: 'ivory-classic-vase',
  unit: 5550000,
  qty: 1,
  en: ['Ivory ribbon box', 'Classic · 20 stems · Glass vase'],
  fa: ['باکس', 'کلاسیک · ۲۰ شاخه · گلدان شیشه‌ای']
});
assert.equal(legacy.id, 'VF-7K2M4Q-classic-card+vase', 'addons keep the product page order');
assert.equal(legacy.en[0], 'VF-7K2M4Q');
assert.equal(legacy.size, 'classic');
assert.ok(
  vfLineHasCard(vfSampleBag()[0]) && vfSampleBag()[0].card,
  'the sample bag pays for the card it writes'
);
assert.equal(vfCardMessages([{...carded, card: 'Love'}], {}, 'en'), '“\u2068Love\u2069”');
assert.equal(
  vfCardMessages([], {card: 'Old'}, 'en'),
  'Old',
  'older orders keep their order-wide message'
);

// The same product shares stock across configurations, and editing one line leaves the others intact.
{
  const product = vfProduct('VF-7K2M4Q');
  const existing = vfBagLine(product, 'classic', [], 3);
  const otherSize = vfBagLine(product, 'petite', [], 7);
  const bag = [existing, otherSize];
  const max = product.quantity - otherSize.qty;
  assert.equal(vfAddBagLine(bag, {...existing, qty: 9})[0].qty, max);
  assert.equal(vfSetBagLineQuantity(bag, existing.id, 9)[0].qty, max);
  assert.equal(vfSetBagLineQuantity(bag, existing.id, 0)[0].qty, 1);
  assert.equal(vfSetBagLineQuantity(bag, existing.id, 9)[1], otherSize);
  assert.equal(existing.qty, 3);

  const full = [{...otherSize, qty: product.quantity}];
  assert.equal(vfAddBagLine(full, existing), full, 'no new line when all stock is allocated');
  assert.equal(vfAddBagLine([otherSize], {...existing, qty: 9})[1].qty, max);
}

// Handover quantities replace matching configurations while untouched lines are repriced.
{
  const [box, orchid] = vfSampleBag();
  const packed = vfLinesParam([{...orchid, qty: 3}]);
  const saved = {bag: [{...box, unit: box.unit - 100}, orchid], priceChanges: {}};
  const received = vfReceiveBag(saved, packed);
  assert.deepEqual(received.bag, [box, {...orchid, qty: 3}]);
  assert.deepEqual(received.priceChanges, {[box.id]: {from: box.unit - 100, to: box.unit}});
  assert.deepEqual(vfReceiveBag({}, packed, [box]).bag, [{...orchid, qty: 3}]);
  assert.deepEqual(vfReceiveBag({}, 'VF-NOPE00...1', [box]).bag, [box]);
  assert.deepEqual(vfReceiveBag({bag: []}, undefined, [box]).bag, []);
}
