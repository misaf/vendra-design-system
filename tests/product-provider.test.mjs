import assert from 'node:assert/strict';
import test from 'node:test';
import {
  productOffer,
  productStock,
  purchasableQuantity
} from '../src/storefront/catalog/product/product-offer.ts';
import {
  addPublicProduct,
  decodePurchaseBag
} from '../src/storefront/catalog/product/public-product-purchase.ts';
import {formatCatalogMoney} from '../src/storefront/pricing/catalog-money.ts';
import {formatLaravelOrderMoney} from '../src/storefront/pricing/laravel-order-money.js';

const price = {amount: 240000, currency: 'IRT'};
const expiresAt = new Date(Date.now() + 3600000).toISOString();
const bag = (lines = [], customerId = 103, currencyCode = 'IRT') => ({
  customerId,
  expiresAt,
  lines,
  currencyCode,
  linesAmount: lines.reduce((sum, line) => sum + line.quantity * (line.unitAmount ?? 0), 0),
  bankTransfer: true
});
const line = (quantity = 2, unitAmount = 250000) => ({
  productId: 71,
  quantity,
  unitAmount,
  name: {en: 'Garden roses', fa: 'رزهای باغی'}
});
const json = (data, status = 200) => Response.json(data, {status});

test('validates stock metadata and purchase limits without inferring readiness or price', () => {
  assert.deepEqual(productStock({inStock: true, quantity: 2, stockThreshold: 4}), {
    status: 'low',
    count: 2
  });
  assert.deepEqual(
    productStock({inStock: false, availableSoon: true, availabilityDate: '2027-01-02T00:00:00Z'}),
    {status: 'soon', date: '2027-01-02'}
  );
  assert.deepEqual(
    productStock({inStock: false, availableSoon: true, availabilityDate: 'invalid'}),
    {status: 'soon', date: null}
  );
  assert.deepEqual(productStock({inStock: true, quantity: '2', stockThreshold: 4}), {status: 'in'});
  assert.equal(productStock({inStock: 'yes'}), undefined);
  assert.equal(purchasableQuantity(productOffer({inStock: true, quantity: 5}, price)), 5);
  assert.equal(purchasableQuantity(productOffer({inStock: true, quantity: 500}, price)), 99);
  assert.equal(purchasableQuantity(productOffer({inStock: true, quantity: 0}, price)), 0);
  assert.equal(purchasableQuantity(productOffer({inStock: true}, price)), 1);
  assert.equal(purchasableQuantity(productOffer({inStock: false, quantity: 5}, price)), 0);
  assert.equal(purchasableQuantity(productOffer({inStock: true, quantity: 5}, null)), 0);
  assert.equal(purchasableQuantity(productOffer({}, price)), 0);
});

test('confirms the backend bag quantity and actual currency/price rather than the estimate', async () => {
  const changes = [];
  const result = await addPublicProduct(
    71,
    2,
    async () => json(bag()),
    async change => {
      changes.push(change);
      return json(bag([line(2, 12500)], 103, 'USD'));
    }
  );
  assert.deepEqual(changes, [{customerId: 103, productId: 71, quantity: 2, add: true}]);
  assert.equal(result.kind, 'confirmed');
  assert.equal(result.line.quantity, 2);
  assert.equal(result.bag.linesAmount, 25000);
  assert.equal(result.existing, false);
  const settings = {languages: ['en'], defaultLanguage: 'en'};
  assert.equal(formatCatalogMoney(price, 'en', settings), '240,000 Toman');
  assert.equal(
    formatCatalogMoney({amount: 13345.25, currency: 'IRR'}, 'en', settings),
    'IRR\u00a013,345.25'
  );
  assert.equal(
    formatLaravelOrderMoney(result.bag.linesAmount, result.bag.currencyCode, 'en', settings),
    '$250.00'
  );
});

test('existing lines and uncertain retries preserve the actual bag line without increasing quantity', async () => {
  let writes = 0;
  const write = async () => {
    writes++;
    throw Error('should not write');
  };
  const result = await addPublicProduct(71, 4, async () => json(bag([line()])), write);
  assert.equal(result.kind, 'confirmed');
  assert.equal(result.existing, true);
  assert.equal(result.line.quantity, 2);
  assert.equal(writes, 0);
  const afterConcurrentAdd = await addPublicProduct(
    71,
    4,
    async () => json(bag()),
    async () => json(bag([line()]))
  );
  assert.equal(afterConcurrentAdd.kind, 'confirmed');
  assert.equal(afterConcurrentAdd.existing, true);
});

test('rejects unauthorized, invalid, stale or malformed bag responses and never announces success', async () => {
  const read = async () => json(bag());
  for (const [status, kind] of [
    [401, 'guest'],
    [422, 'invalid'],
    [503, 'failed']
  ]) {
    assert.deepEqual(await addPublicProduct(71, 2, read, async () => json({}, status)), {kind});
  }
  assert.deepEqual(
    await addPublicProduct(
      71,
      2,
      async () => json({}, 401),
      async () => {
        throw Error('must not write');
      }
    ),
    {kind: 'guest'}
  );
  assert.deepEqual(await addPublicProduct(71, 100, read), {kind: 'invalid'});
  assert.deepEqual(await addPublicProduct(71, 2, read, async () => json(bag([line()], 104))), {
    kind: 'failed'
  });
  assert.deepEqual(await addPublicProduct(71, 2, read, async () => json(bag())), {kind: 'invalid'});
  assert.deepEqual(await addPublicProduct(71, 2, read, async () => json(bag([line(2, null)]))), {
    kind: 'invalid'
  });
  assert.equal(decodePurchaseBag({...bag([line()]), linesAmount: 0}), null);
  assert.equal(decodePurchaseBag(bag([line(), line()])), null);
  assert.equal(decodePurchaseBag(bag([line(-1)])), null);
  assert.equal(
    decodePurchaseBag({...bag([line()]), expiresAt: new Date(Date.now() - 1000).toISOString()}),
    null
  );
});

test('live product composition and recently viewed fail closed when supplied data is missing or malformed', async () => {
  const {productComposition} =
    await import('../src/storefront/catalog/product/product-composition.ts');
  const {recentProductCards} = await import('../src/storefront/catalog/product/live-history.js');
  const sample = {id: 'VF-FIXTURE'};
  const details = {name: 'Fixture', description: null};
  assert.deepEqual(productComposition(undefined, sample, details, true), {kind: 'missing'});
  assert.equal(productComposition(undefined, sample, details, false).kind, 'sample');
  const card = {id: 'RICH', name: 'Garden roses', price: '$12', images: []};
  assert.deepEqual(
    recentProductCards(
      [
        card,
        card,
        {...card, id: 'VF-FIXTURE'},
        {id: 'INVALID', name: 'Invalid', price: '$1', images: [null]}
      ],
      ['RICH', 'INVALID']
    ),
    [card]
  );
  assert.deepEqual(recentProductCards({data: [card]}, ['RICH']), []);
  assert.deepEqual(productStock({inStock: true, quantity: 0}), {status: 'out'});
});

test('lost response retry finds the existing confirmed bag line without another mutation', async () => {
  let current = bag();
  let writes = 0;
  const read = async () => json(current);
  const write = async () => {
    writes++;
    current = bag([line()]);
    throw Error('lost response');
  };
  assert.deepEqual(await addPublicProduct(71, 2, read, write), {kind: 'failed'});
  const recovered = await addPublicProduct(71, 2, read, write);
  assert.equal(recovered.kind, 'confirmed');
  assert.equal(recovered.existing, true);
  assert.equal(writes, 1);
});
