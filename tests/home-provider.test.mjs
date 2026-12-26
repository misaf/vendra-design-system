import assert from 'node:assert/strict';
import test from 'node:test';
import {createDemoHomeProvider} from '../src/demo/home-provider.ts';
import {
  createPublicHomeProvider,
  homeCollection
} from '../src/storefront/catalog/home/public-home-provider.ts';
import {
  homeSectionSettings,
  visibleHomeSections,
  sectionHeading
} from '../src/storefront/catalog/home/home-settings.ts';

const products = [
  {id: 'curated-2', name: 'Sold out', images: [], price: '$12', stock: 'out'},
  {id: 'curated-1', name: 'Roses', images: [], price: '$20'}
];
const categories = homeCollection([{slug: 'roses', label: 'Roses'}]);
const journal = homeCollection([{slug: 'spring', title: 'Spring', excerpt: 'Flowers'}]);
const inputs = {
  catalog: async () => ({categories, products: homeCollection(products)}),
  featured: async () => homeCollection(products),
  journal: async () => journal,
  newsletter: true,
  saved: true
};

test('equivalent provider models preserve curated ranking, sold-out stock and localized section configuration', async () => {
  const sections = [
    {id: 'journal', visible: true, heading: {en: 'News', fa: 'خبرها'}},
    {id: 'featured', visible: true},
    {id: 'categories', visible: false},
    {id: 'newsletter', visible: true},
    {id: 'featured', visible: true},
    {id: 'unknown'}
  ];
  const live = await createPublicHomeProvider({...inputs, sections}).read();
  const demo = await createDemoHomeProvider({...live, saved: 'local'}).read();
  for (const model of [live, demo]) {
    assert.deepEqual(model.featured.value, products);
    assert.deepEqual(visibleHomeSections(model), ['journal', 'featured', 'newsletter']);
    assert.equal(
      sectionHeading(model, 'journal', 'fa', {languages: ['fa'], defaultLanguage: 'fa'}),
      'خبرها'
    );
  }
  assert.deepEqual(
    homeSectionSettings([
      {id: 'studio', visible: 'false'},
      {id: 'newsletter', heading: {en: 1}}
    ]),
    [{id: 'newsletter', visible: true, heading: {}}]
  );
});

test('unavailable catalog and empty featured preserve independent published content without sample data', async () => {
  const model = await createPublicHomeProvider({
    ...inputs,
    catalog: async () => {
      throw Error('offline');
    },
    featured: async () => homeCollection([]),
    newsletter: false,
    saved: false
  }).read();
  assert.deepEqual(model.studio, {kind: 'failed', reason: 'unavailable'});
  assert.deepEqual(model.featured, {kind: 'empty'});
  assert.deepEqual(model.occasions, {kind: 'unsupported'});
  assert.deepEqual(model.weddings, {kind: 'unsupported'});
  assert.deepEqual(model.newsletter, {kind: 'disabled'});
  assert.equal(model.saved, 'unsupported');
  assert.deepEqual(visibleHomeSections(model), ['studio', 'journal']);
  const failed = await createPublicHomeProvider({
    ...inputs,
    featured: async () => {
      throw Error('offline');
    },
    journal: async () => ({kind: 'disabled'})
  }).read();
  assert.deepEqual(failed.featured, {kind: 'failed', reason: 'unavailable'});
  assert.deepEqual(visibleHomeSections(failed), ['categories', 'studio', 'newsletter']);
});
