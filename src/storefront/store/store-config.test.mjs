import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {useBag} from '../cart/bag/useBag.js';
import {VF_ADDONS} from '../catalog/catalog.js';
import {sampleHomeModel} from '../catalog/home/sample-home-model.ts';
import {visibleHomeSections} from '../catalog/home/home-settings.ts';
import {useShop} from '../catalog/shop/useShop.js';
import {createSampleCatalogProvider} from '../catalog/sample-catalog-provider.ts';
import {useCheckout} from '../checkout/order-checkout/useCheckout.js';
import {useContact} from '../content/contact/useContact.js';
import {useFaq} from '../content/faq/useFaq.js';
import {useAccount} from '../customer/account/useAccount.js';
import {vfSampleBag} from '../cart/cart-lines.js';
import {defaultPaymentMethod, paymentOptions} from '../checkout/payment-options.js';
import {vfCopy as policyCopy} from '../content/policy/copy.js';
import {vfDeliveryHint} from '../delivery/delivery-copy.js';
import {vfDeliveryDays} from '../delivery/delivery-schedule.js';
import {vfZone} from '../delivery/delivery-zones.js';
import {vfTotals} from '../pricing/order-totals.js';
import {vfShellNavigation} from '../shell/navigation.js';
import {vfReadRoute} from '../shell/routing.js';
import {VF_STORE, vfPaymentMethods} from './store-config.js';

function configure(t, fixture) {
  const previous = Object.fromEntries(Object.keys(fixture).map(key => [key, VF_STORE[key]]));
  Object.assign(VF_STORE, fixture);
  t.after(() => Object.assign(VF_STORE, previous));
}

test('store navigation and policy copy honor disabled features and channels', t => {
  configure(t, {
    features: [],
    languages: ['fa'],
    whatsapp: null,
    instagram: null,
    paymentMethods: [{id: 'whatsapp'}, {id: 'online'}]
  });
  const shell = vfShellNavigation({lang: 'fa'}, 'home');
  assert.equal(shell.hasLang, false);
  assert.equal(shell.waHref, '');
  assert.deepEqual(
    shell.tabs.map(tab => tab.id),
    ['home', 'shop', 'bag']
  );
  assert.doesNotMatch(shell.menuItems.map(item => item.label).join(' '), /عروسی|دفترچه/);
  assert.equal(shell.footer.studio.length, 4);

  for (const route of ['/en/weddings/', '/en/journal/', '/en/journal/morning-at-the-studio/'])
    assert.equal(vfReadRoute(route).view, 'notfound');
  assert.equal(vfReadRoute('/en/faq/').lang, 'fa');
  assert.deepEqual(vfReadRoute('/en/shop/?filters=same,roses').filters, ['roses']);

  const {privacy, shipping} = policyCopy({fa: true, lang: 'fa'}).docs;
  assert.doesNotMatch(JSON.stringify(privacy), /یادآور|خبرنامه/);
  assert.doesNotMatch(JSON.stringify(shipping), /ارسال همان روز برای سفارش تا/);
  assert.equal(vfDeliveryHint(vfZone('central'), false), '');
  const now = new Date('2026-10-05T09:00:00+03:30');
  assert.equal(vfDeliveryDays('central', now)[0].offset, 1);
  assert.equal(vfTotals(vfSampleBag(), {zone: 'central', promo: 'WELCOME10'}).discount, 0);
  assert.deepEqual(
    vfPaymentMethods().map(method => method.id),
    ['online']
  );

  const addons = VF_ADDONS.splice(0);
  t.after(() => VF_ADDONS.push(...addons));
  function StorefrontConfiguration() {
    const props = {lang: 'fa'};
    const home = sampleHomeModel('fa', {languages: ['fa'], defaultLanguage: 'fa'});
    const shop = useShop(
      props,
      createSampleCatalogProvider('fa', {languages: ['fa'], defaultLanguage: 'fa'})
    );
    const bag = useBag(props);
    const account = useAccount({...props, tab: 'reminders'});
    const checkout = useCheckout(props);
    const contact = useContact(props);
    assert.equal(home.journal.kind, 'disabled');
    assert.equal(home.newsletter.kind, 'disabled');
    assert.equal(home.weddings.kind, 'disabled');
    assert.ok(
      !visibleHomeSections(home).some(id => ['journal', 'newsletter', 'weddings'].includes(id))
    );
    assert.equal(shop.chips.length, 3);
    assert.equal(bag.promoShown, false);
    assert.equal(bag.cardsShown, false);
    assert.ok(bag.cardLines.every(line => !line.noCard));
    assert.ok(!account.tabItems.some(tab => ['balance', 'reminders'].includes(tab.id)));
    assert.equal(account.isReminders, false);
    assert.equal(checkout.method, 'online');
    assert.equal(checkout.showMethods, false);
    assert.deepEqual(
      contact.rows.map(row => row.icon),
      ['map-pin', 'clock', 'phone']
    );
    return null;
  }
  renderToStaticMarkup(createElement(StorefrontConfiguration));
});

test('policy copy and selection respect the store’s payment methods', t => {
  const card = VF_STORE.paymentMethods.find(method => method.id === 'card');
  configure(t, {paymentMethods: [card]});
  const docs = policyCopy({fa: false, lang: 'en'}).docs;
  assert.match(JSON.stringify(docs.terms), /You can pay by card-to-card transfer\./);
  assert.match(JSON.stringify(docs.privacy), /only ask for the last four digits/);
  assert.doesNotMatch(JSON.stringify(docs.privacy), /Online payments/);
  assert.match(JSON.stringify(docs.accessibility), /Known limits/);
  assert.doesNotMatch(JSON.stringify(docs.accessibility), /bank’s own page/);
  assert.equal(defaultPaymentMethod(paymentOptions(vfPaymentMethods())), 'card');

  function CardOnlyCheckout() {
    const english = useCheckout({lang: 'en'});
    const persian = useCheckout({lang: 'fa'});
    const bag = useBag({lang: 'en'});
    assert.equal(english.showMethods, false);
    assert.equal(english.method, 'card');
    assert.equal(english.payment.cardNumber, card.cardNumber);
    assert.equal(persian.payment.holder, card.holder.fa);
    assert.equal(persian.payment.bank, card.bank.fa);
    assert.match(bag.t.payNote, /^You pay on the next step: card-to-card\./);
    return null;
  }
  renderToStaticMarkup(createElement(CardOnlyCheckout));

  VF_STORE.paymentMethods = [{id: 'cod', zones: ['central']}];
  assert.equal(defaultPaymentMethod(paymentOptions(vfPaymentMethods(), {zone: 'central'})), 'cod');
  assert.equal(defaultPaymentMethod(paymentOptions(vfPaymentMethods(), {zone: 'tehran'})), null);

  VF_STORE.paymentMethods = [{id: 'whatsapp'}, {id: 'online'}, card];
  const options = paymentOptions(vfPaymentMethods(), {zone: 'tehran'});
  assert.deepEqual(
    options.map(option => option.id),
    ['whatsapp', 'online', 'card']
  );
  assert.equal(defaultPaymentMethod(options), 'whatsapp');
});

test('the storefront renders Persian FAQ groups and keeps the shop’s bounded price results', () => {
  function ConfiguredRoutes() {
    const faq = useFaq({lang: 'fa', tenant: 'clay'});
    const shop = useShop(
      {
        lang: 'en',
        routeInfo: {view: 'shop', min: 2000000, max: 4000000, stock: true}
      },
      createSampleCatalogProvider('en', {languages: ['en', 'fa'], defaultLanguage: 'en'})
    );
    assert.equal(faq.dir, 'rtl');
    assert.equal(faq.tenant, 'clay');
    assert.equal(faq.groups.length, 3);
    assert.equal(
      faq.groups.reduce((count, group) => count + group.items.length, 0),
      9
    );
    assert.match(faq.groups[0].items[0].content, /۸۰٬۰۰۰/);
    assert.equal(shop.items.length, 3);
    assert.equal(shop.price[0], 2000000);
    assert.match(shop.formatPrice(2000000), /2,000,000/);
    return null;
  }
  renderToStaticMarkup(createElement(ConfiguredRoutes));
});
