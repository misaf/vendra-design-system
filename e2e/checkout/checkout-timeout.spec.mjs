import {test, expect} from '@playwright/test';
import {openSite, scanAxe, chooseDeliveryTime} from '../helpers.mjs';

const MORNING = new Date('2026-10-05T09:00:00+03:30');
const visibleButton = (page, name) =>
  page.getByRole('button', {name, exact: true}).filter({visible: true});
async function delivery(page, fa) {
  await page.locator('#vf-name').fill('Test Recipient');
  await page.locator('#vf-phone').fill('09120000000');
  const map = page.locator('#vf-map.leaflet-container');
  await expect(map).toBeVisible();
  await map.click({position: {x: 120, y: 100}});
  await expect(page.locator('#vf-map-status')).toHaveText(/[0-9۰-۹]{2}[.٫][0-9۰-۹]/);
  await page.locator('#vf-address').fill('Test street 12, unit 3');
  await page.locator('#vf-sender').fill('Test Sender');
  await page.locator('#vf-sender-phone').fill('09121111111');
  await chooseDeliveryTime(page);
  await visibleButton(page, fa ? 'ادامه و پرداخت' : 'Continue to payment').click();
  await expect(page.locator('.vf-checkout-summary')).toBeVisible();
}

// 'stall': the first checkout commits but never answers. 'pending': the server answers 409,
// meaning the first request with this key is still running there.
for (const [lang, first] of [
  ['en', 'stall'],
  ['fa', 'stall'],
  ['en', 'pending'],
  ['fa', 'pending'],
  ['en', 'invalid receipt'],
  ['fa', 'invalid receipt']
]) {
  const fa = lang === 'fa';
  test(`an unanswered checkout (${first}) stays unconfirmed and the retry reuses its key (${lang})`, async ({
    page
  }) => {
    await page.clock.install({time: MORNING});
    await openSite(page, 'bag', lang, {step: 'delivery'});
    await delivery(page, fa);
    // A local checkout stub holds or returns an unconfirmed response before a successful retry.
    const acceptedLine = {
      id: 1,
      sellableType: 'product',
      sellableId: 101,
      name: 'Accepted bouquet',
      quantity: 2,
      unitAmount: 1000,
      lineAmount: 1800,
      metadata: {token: 'VF-7K2M4Q'}
    };
    const receipt = {
      number: 'VN-TEST',
      itemsAmount: 1800,
      deliveryAmount: 0,
      totalAmount: 1800
    };
    let release;
    const held = new Promise(resolve => (release = resolve));
    const requests = [];
    const acceptedOrders = new Map();
    const storedAttempts = () =>
      page.evaluate(() =>
        Object.keys(sessionStorage)
          .filter(key => key.startsWith('vf-checkout-attempt:'))
          .map(key => JSON.parse(sessionStorage.getItem(key)))
      );
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/__slow-checkout-api/**', async route => {
      const request = route.request();
      if (request.method() !== 'POST' || !new URL(request.url()).pathname.endsWith('/checkout'))
        return route.fulfill({json: {}});
      requests.push({key: request.headers()['idempotency-key'], body: request.postDataJSON()});
      if (first === 'invalid receipt') {
        return route.fulfill({
          status: 201,
          json: {
            ...receipt,
            lines: [requests.length === 1 ? {...acceptedLine, lineAmount: null} : acceptedLine]
          }
        });
      }
      if (requests.length === 1 && first === 'pending')
        return route.fulfill({status: 409, json: {detail: 'In progress'}});
      const {key, body} = requests.at(-1);
      if (!acceptedOrders.has(key)) {
        acceptedOrders.set(key, {body, number: `VN-TEST-${acceptedOrders.size + 1}`});
      }
      const accepted = acceptedOrders.get(key);
      if (JSON.stringify(accepted.body) !== JSON.stringify(body))
        return route.fulfill({status: 409, json: {detail: 'Checkout payload changed'}});
      if (requests.length === 1) {
        await held;
        return route.abort().catch(() => {});
      }
      return route.fulfill({json: {number: accepted.number}});
    });
    await page.evaluate(() => window.__vfRuntime.api.setBase('/__slow-checkout-api'));
    try {
      const cod = page.getByRole('radio', {
        name: fa ? 'پرداخت در محل' : 'Pay on delivery',
        exact: true
      });
      // The payment step can still be mounting and render its default method again, so the
      // choice is retried until it holds.
      await expect(async () => {
        await cod.press('Space', {timeout: 2_000});
        await expect(cod).toBeChecked({timeout: 1_000});
      }).toPass({timeout: 15_000});
      const place = () => visibleButton(page, fa ? 'تأیید سفارش نمونه' : 'Confirm demo order');
      await place().click();
      await expect.poll(() => requests.length).toBe(1);
      expect(requests[0].key).toMatch(/^[0-9a-f-]{36}$/);
      if (first === 'stall') {
        await expect(place()).toBeDisabled();
        // Just before the write timeout nothing has changed; at it, the page stops waiting.
        await page.clock.runFor(19000);
        await expect(place()).toBeDisabled();
        await page.clock.runFor(1500);
      }
      const unconfirmed = page
        .getByRole('alert')
        .filter({hasText: fa ? 'ثبت سفارش شما تأیید نشد' : 'We couldn’t confirm your order'});
      await expect(unconfirmed).toBeVisible();
      await expect(unconfirmed).toContainText(
        fa ? 'پیام‌هایتان را بررسی کنید' : 'Check your messages before trying again'
      );
      // Switching method would send a different order under a new key, so it isn't offered here.
      await expect(
        visibleButton(page, fa ? 'انتخاب روش دیگر' : 'Choose another method')
      ).toHaveCount(0);
      const methods = page.getByRole('radiogroup').filter({has: cod}).getByRole('radio');
      for (const radio of await methods.all()) await expect(radio).toBeDisabled();
      await expect
        .poll(() => page.evaluate(() => window.__vfSite.state.checkoutPending))
        .toBe(false);
      expect(await page.evaluate(() => window.__vfSite.state.orders)).toHaveLength(0);
      expect(await storedAttempts()).toMatchObject([
        {key: requests[0].key, request: requests[0].body}
      ]);
      if (first === 'stall') {
        expect(acceptedOrders.size).toBe(1);
        // Simulate an empty current bag after the server consumed the original cart.
        await page.evaluate(() => {
          const key = Object.keys(sessionStorage).find(name => name.startsWith('vendra-template:'));
          const session = JSON.parse(sessionStorage.getItem(key));
          session.bag = [];
          sessionStorage.setItem(key, JSON.stringify(session));
        });
        await page.addInitScript(() => {
          Object.defineProperty(window, '__vfRuntime', {
            configurable: true,
            set(runtime) {
              runtime.api.setBase('/__slow-checkout-api');
              Object.defineProperty(window, '__vfRuntime', {
                configurable: true,
                writable: true,
                value: runtime
              });
            }
          });
        });
        await page.reload({waitUntil: 'domcontentloaded'});
        await expect(unconfirmed).toBeVisible({timeout: 30000});
        await expect(page).toHaveURL(/\/checkout\/$/);
        expect(requests).toHaveLength(1);
      }
      expect(await scanAxe(page)).toEqual([]);
      await visibleButton(page, fa ? 'تلاش دوباره' : 'Try again').click();
      await expect(unconfirmed).toHaveCount(0);
      // Retrying keeps the method as sent until an attempt is answered.
      await expect(cod).toBeChecked();
      await expect(cod).toBeDisabled();
      await place().click();
      await expect.poll(() => requests.length).toBe(2);
      expect(requests[1].key).toBe(requests[0].key);
      expect(requests[1].body).toEqual(requests[0].body);
      if (first === 'stall') {
        expect(acceptedOrders.size).toBe(1);
        await expect(
          page.getByRole('link', {name: fa ? 'مشاهده سفارش' : 'View order', exact: true})
        ).toBeVisible();
      } else {
        await expect(page.getByRole('heading', {level: 1})).toContainText(
          fa ? 'سپاس' : 'Thank you'
        );
      }
      expect(await page.evaluate(() => window.__vfSite.state.orders)).toHaveLength(1);
      if (first === 'invalid receipt') {
        await page
          .getByRole('link', {name: fa ? 'پیگیری سفارش' : 'Track order', exact: true})
          .click();
        await expect(page.locator('.vf-track-summary')).toContainText('Accepted bouquet');
        await expect(page.locator('.vf-track-summary')).toContainText(fa ? '۱٬۸۰۰' : '1,800');
      }
      // Confirmed: the key is dropped, so a later order of the same bag is a new request.
      expect(await storedAttempts()).toEqual([]);
      expect(errors).toEqual([]);
    } finally {
      release();
    }
  });
}
