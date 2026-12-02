import assert from 'node:assert/strict';
import vm from 'node:vm';
import {sharedLogic, pageScript} from '../../../tests/page-script.mjs';
function presentation(settings = {}) {
  const timers = new Map();
  let timerId = 0;
  const ctx = {
    URL,
    URLSearchParams,
    history: {state: null, replaceState() {}},
    console,
    document: {
      getElementById: () => null,
      visibilityState: 'visible',
      addEventListener() {},
      removeEventListener() {}
    },
    navigator: {},
    location: {
      pathname: '/',
      search: '',
      href: 'http://localhost/'
    },
    localStorage: {
      getItem: key => (key === 'vf-presentation' ? JSON.stringify(settings) : null),
      setItem() {}
    },
    sessionStorage: {getItem: () => null, setItem() {}},
    setTimeout: (fn, ms) => {
      timers.set(++timerId, {fn, ms});
      return timerId;
    },
    clearTimeout: id => timers.delete(id),
    setInterval: (fn, ms) => {
      timers.set(++timerId, {fn, ms});
      return timerId;
    },
    clearInterval: id => timers.delete(id)
  };
  ctx.window = {
    innerWidth: 1280,
    addEventListener() {},
    removeEventListener() {},
    scrollTo() {},
    matchMedia: () => ({matches: false, addEventListener() {}, removeEventListener() {}})
  };
  vm.createContext(ctx);
  vm.runInContext(sharedLogic + pageScript('counter') + '\nthis.Logic=Component;', ctx);
  return {page: new ctx.Logic({lang: 'en'}), timers};
}
{
  const {page} = presentation({
    displayCollection: 'selected',
    displayIds: ['VF-8RD5WN', 'unknown', 'VF-7K2M4Q', 'VF-8RD5WN']
  });
  assert.deepEqual(Array.from(page.state.settings.displayIds), ['VF-8RD5WN', 'VF-7K2M4Q']);
  assert.equal(page.renderVals().displayProduct.id, 'VF-8RD5WN');
  page.renderVals().setQ('7k2');
  assert.equal(
    page.renderVals().displayProduct.id,
    'VF-8RD5WN',
    'customer searches do not change the saved collection'
  );
  page.setState({shortlist: ['VF-4CJ6ZB']});
  assert.equal(
    page.renderVals().displayProduct.id,
    'VF-8RD5WN',
    'customer shortlist changes do not change the saved collection'
  );
  page.renderVals().useShortlist();
  assert.equal(page.renderVals().displayProduct.id, 'VF-4CJ6ZB');
}
{
  const {page} = presentation({displayCollection: 'category', displayCategory: 'boxes'});
  assert.equal(page.renderVals().displayProduct.id, 'VF-7K2M4Q');
  page.renderVals().nextDisplay();
  const next = page.renderVals().preloadProducts[0];
  assert.equal(next.id, 'VF-4CJ6ZB');
  page.renderVals().displayLoaded(next.imageKey);
  assert.equal(page.renderVals().displayProduct.id, 'VF-4CJ6ZB');
}
{
  const {page} = presentation({
    displayCollection: 'selected',
    displayIds: ['VF-6MT3VY', 'VF-8RD5WN', 'VF-7K2M4Q'],
    readyOnly: true,
    hideSoldOut: true
  });
  assert.equal(page.renderVals().displayProduct.id, 'VF-8RD5WN');
  assert.equal(page.renderVals().preloadProducts[0].id, 'VF-8RD5WN');
  page.renderVals().setDisplayCollection('selected');
  page
    .renderVals()
    .collectionProducts.find(product => product.id === 'VF-8RD5WN')
    .toggle(false);
  assert.equal(
    page.renderVals().displayProduct,
    null,
    'an empty eligible collection never falls back to unrelated designs'
  );
}
console.log('Passed curated collections, category loops, validation and customer-state isolation.');
