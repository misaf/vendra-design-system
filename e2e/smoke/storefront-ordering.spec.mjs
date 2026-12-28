import {expect, test} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {chooseDeliveryTime, pinDelivery, scanAxe, stubMapTiles} from '../helpers.mjs';
import {orderingCustomers} from './customer-bag-fixture.mjs';

const output = 'e2e/test-results/ordering-parity';
const cookie = customer => ({
  name: '__Host-vendra-customer-session',
  value: customer.sessionId,
  domain: '127.0.0.1',
  path: '/',
  secure: true,
  httpOnly: true,
  sameSite: 'Lax'
});

for (const lang of ['en', 'fa']) {
  test('offline bag and exact checkout recovery in ' + lang, async ({page, context}) => {
    const customer = orderingCustomers[lang === 'en' ? 0 : 1];
    const origin = 'http://127.0.0.1:' + (lang === 'en' ? 3044 : 3045) + '/' + lang;
    const fa = lang === 'fa';
    const copy = (en, persian) => (fa ? persian : en);
    const attempts = [];
    let releaseQuantityWrite;
    const quantityWrite = new Promise(resolve => {
      releaseQuantityWrite = resolve;
    });
    await context.addCookies([cookie(customer)]);
    await stubMapTiles(page);
    await page.setViewportSize({width: fa ? 390 : 1280, height: 900});
    await page.route(/\/api\/customer-ordering\/\?action=(bag|review|place)$/, async route => {
      if (route.request().method() === 'GET') return route.continue();
      const request = route.request();
      if (request.method() === 'PUT' && request.postDataJSON().quantity === 2) await quantityWrite;
      const response = await route.fetch({
        headers: {...(await request.allHeaders()), origin: 'https://rosehouse.example.test'}
      });
      if (request.url().endsWith('action=place')) {
        attempts.push({
          body: request.postDataJSON(),
          key: request.headers()['idempotency-key'],
          status: response.status()
        });
        if (attempts.length === 1 && response.status() === 201) return route.abort();
      }
      await route.fulfill({response});
    });
    await page.goto(origin + '/bag/');
    const main = page.getByRole('main');
    const line = main.locator('.ag-line');
    await expect(line).toContainText(copy('Garden roses', 'رزهای باغی'));
    await expect(page.locator('html')).toHaveAttribute('dir', fa ? 'rtl' : 'ltr');
    const increment = line.getByRole('button', {name: copy('Increase quantity', 'افزایش تعداد')});
    const remove = line.getByRole('button', {name: copy('Remove', 'حذف'), exact: true});
    await increment.click();
    try {
      await expect(increment).toBeDisabled();
      await expect(remove).toBeDisabled();
    } finally {
      releaseQuantityWrite();
    }
    await expect(remove).toBeEnabled();
    await expect(line.locator('.ag-qty__val')).toHaveValue(copy('2', '۲'));
    await expect(line).toContainText(copy('520,000 Toman', '۵۲۰٬۰۰۰ تومان'));
    mkdirSync(output, {recursive: true});
    for (const width of [390, 1280]) {
      await page.setViewportSize({width, height: 900});
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: output + '/laravel-bag-' + lang + '-' + width + '.png',
        animations: 'disabled'
      });
      expect(await scanAxe(page, {restoreBottomBar: true}), 'bag ' + lang + ' ' + width).toEqual(
        []
      );
    }
    await page.setViewportSize({width: fa ? 390 : 1280, height: 900});
    await increment.click();
    await expect(main.getByRole('alert')).toContainText(
      copy('Some items are unavailable', 'برخی کالاها موجود نیستند')
    );
    await expect(line.locator('.ag-qty__val')).toHaveValue(copy('2', '۲'));
    await page
      .getByRole('link', {name: copy('Checkout', 'ثبت سفارش'), exact: true})
      .locator('visible=true')
      .click();
    await main.getByLabel(copy('Recipient name', 'نام گیرنده')).fill('Mina');
    await main.getByLabel(copy('Latitude', 'عرض جغرافیایی')).fill('10');
    await main.getByLabel(copy('Longitude', 'طول جغرافیایی')).fill('52.58');
    const review = main.getByRole('button', {name: copy('Review order', 'بررسی سفارش')});
    await review.click();
    await expect(main.getByRole('alert')).toContainText(
      copy('custom delivery quote', 'نیاز به استعلام')
    );
    await main.getByLabel(copy('Latitude', 'عرض جغرافیایی')).fill('29.59');
    await review.click();
    await expect(main).toContainText(copy('530,000 Toman', '۵۳۰٬۰۰۰ تومان'));
    await expect(main).toContainText(copy('Bank transfer', 'انتقال بانکی'));
    for (const width of [390, 1280]) {
      await page.setViewportSize({width, height: 900});
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: output + '/laravel-checkout-' + lang + '-' + width + '.png',
        animations: 'disabled'
      });
      expect(
        await scanAxe(page, {restoreBottomBar: true}),
        'checkout ' + lang + ' ' + width
      ).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    }
    await page.setViewportSize({width: fa ? 390 : 1280, height: 900});
    await page
      .getByRole('button', {name: copy('Place order', 'ثبت سفارش'), exact: true})
      .locator('visible=true')
      .evaluate(button => {
        button.click();
        button.click();
      });
    await expect(main).toContainText(
      copy('We could not confirm the result yet', 'هنوز نتیجهٔ سفارش تأیید نشده است')
    );
    await page.reload();
    await main.getByRole('button', {name: copy('Retry', 'تلاش دوباره'), exact: true}).click();
    await expect(main).toContainText('ORD-OFFLINE-' + customer.id);
    expect(attempts).toHaveLength(2);
    expect(attempts[1]).toEqual(attempts[0]);
    await expect(
      main.getByRole('heading', {name: copy('Order received', 'سفارش دریافت شد')})
    ).toBeVisible();
    await expect(main).toContainText(
      copy('Bank transfer is pending verification.', 'انتقال بانکی در انتظار تأیید است.')
    );
    const orderLink = main.getByRole('link', {
      name: copy('View order', 'مشاهدهٔ سفارش'),
      exact: true
    });
    await expect(orderLink).toHaveAttribute(
      'href',
      new RegExp('/track/\\?order=' + customer.id + '$')
    );
    const orderOutput = 'e2e/test-results/orders-parity';
    mkdirSync(orderOutput, {recursive: true});
    for (const width of [390, 1280]) {
      await page.setViewportSize({width, height: 900});
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: orderOutput + '/laravel-confirmation-' + lang + '-' + width + '.png',
        animations: 'disabled'
      });
      expect(await scanAxe(page, {restoreBottomBar: true})).toEqual([]);
    }
    await orderLink.click();
    await expect(main.locator('.vf-track-header')).toContainText('ORD-OFFLINE-' + customer.id);
    await expect(main.locator('.vf-track-summary')).toContainText(
      copy('530,000 Toman', '۵۳۰٬۰۰۰ تومان')
    );

    const history = await context.request.get(
      new URL('/api/customer-orders/?page=1&customer=' + customer.id, origin).href
    );
    expect(history.status()).toBe(200);
    expect((await history.json()).orders).toMatchObject([
      {number: 'ORD-OFFLINE-' + customer.id, totalAmount: 530000}
    ]);
    await page.goto(origin + '/bag/');
    await expect(main).toContainText(copy('Your bag is empty', 'سبد خرید شما خالی است'));
  });
}

test('guest and disabled offline gateway expose no checkout action', async ({page, context}) => {
  const origin = 'http://127.0.0.1:3044/en';
  await page.goto(origin + '/bag/');
  await expect(page.getByRole('main')).toContainText('Sign in to order');
  await context.addCookies([cookie(orderingCustomers[2])]);
  await page.reload();
  await expect(page.getByRole('main')).toContainText('Bank transfer is currently unavailable.');
  await expect(page.getByRole('link', {name: 'Checkout', exact: true})).toHaveCount(0);
  await page.goto(origin + '/checkout/');
  await expect(page.getByRole('main')).toContainText('Bank transfer is currently unavailable.');
});

for (const lang of ['en', 'fa']) {
  test('demo bag and checkout share the commerce layouts in ' + lang, async ({page}) => {
    const fa = lang === 'fa';
    const origin = 'http://127.0.0.1:' + (fa ? 3040 : 3041) + '/' + lang;
    await stubMapTiles(page);
    await page.goto(origin + '/bag/');
    await expect(page.locator('.vf-bag-columns .vf-bag-line').first()).toBeVisible();
    mkdirSync(output, {recursive: true});
    for (const width of [390, 1280]) {
      await page.setViewportSize({width, height: 900});
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: output + '/demo-bag-' + lang + '-' + width + '.png',
        animations: 'disabled'
      });
    }
    await page.goto(origin + '/bag/?step=delivery');
    await page.locator('#vf-name').fill('Shirin Ahmadi');
    await page.locator('#vf-phone').fill('09121234567');
    await pinDelivery(page);
    await page.locator('#vf-address').fill('Plaque 12, unit 3');
    await page.locator('#vf-sender').fill('Sara Karimi');
    await page.locator('#vf-sender-phone').fill('09121112233');
    await chooseDeliveryTime(page);
    await page
      .getByRole('button', {name: fa ? 'ادامه و پرداخت' : 'Continue to payment', exact: true})
      .locator('visible=true')
      .first()
      .click();
    await expect(page.locator('.vf-checkout-delivery-review')).toBeVisible();
    for (const width of [390, 1280]) {
      await page.setViewportSize({width, height: 900});
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: output + '/demo-checkout-' + lang + '-' + width + '.png',
        animations: 'disabled'
      });
    }
    await page.locator('#vf-last4').fill('6037');
    await page
      .getByRole('button', {name: fa ? 'پرداخت کردم — ثبت سفارش' : 'I’ve paid — place order'})
      .locator('visible=true')
      .first()
      .click();
    await expect(page.locator('.vf-checkout-success')).toBeVisible();
    const orderOutput = 'e2e/test-results/orders-parity';
    mkdirSync(orderOutput, {recursive: true});
    for (const width of [390, 1280]) {
      await page.setViewportSize({width, height: 900});
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: orderOutput + '/demo-confirmation-' + lang + '-' + width + '.png',
        animations: 'disabled'
      });
    }
  });
}

test('changed or expired quotes require a fresh review and preserve the bag', async ({
  page,
  context
}) => {
  const customer = orderingCustomers[3];
  const origin = 'http://127.0.0.1:3044/en';
  await context.addCookies([cookie(customer)]);
  await stubMapTiles(page);
  await page.route(/\/api\/customer-ordering\/\?action=(bag|review|place)$/, async route => {
    if (route.request().method() === 'GET') return route.continue();
    await route.fulfill({
      response: await route.fetch({
        headers: {...(await route.request().allHeaders()), origin: 'https://rosehouse.example.test'}
      })
    });
  });
  await page.goto(origin + '/checkout/');
  const main = page.getByRole('main');
  for (const [reference, message] of [
    ['EXPIRED-FIXTURE', 'The review expired or the order changed'],
    ['FEE-CHANGED-FIXTURE', 'The review expired or the order changed']
  ]) {
    await main.getByLabel('Recipient name').fill('Mina');
    await main.getByLabel('Latitude').fill('29.59');
    await main.getByLabel('Longitude').fill('52.58');
    await main.getByLabel('Bank transfer reference (optional)').fill(reference);
    await main.getByRole('button', {name: 'Review order', exact: true}).click();
    await expect(main).toContainText('260,000 Toman');
    await page
      .getByRole('button', {name: 'Place order', exact: true})
      .locator('visible=true')
      .click();
    await expect(main.getByRole('alert')).toContainText(message);
    await expect(main.getByRole('button', {name: 'Review order', exact: true})).toBeVisible();
    await expect(main.getByRole('button', {name: 'Place order', exact: true})).toHaveCount(0);
  }
  await page.goto(origin + '/bag/');
  await expect(main.locator('.ag-qty__val')).toHaveValue('1');
  await main.getByRole('button', {name: 'Remove', exact: true}).click();
  await expect(main.getByRole('heading', {name: 'Your bag is empty'})).toBeVisible();
  await context.addCookies([cookie({sessionId: 'f'.repeat(64)})]);
  await page.reload();
  await expect(main).toContainText('Sign in to order');
  await expect(main.locator('.ag-line')).toHaveCount(0);
});

test('confirmed receipt offers only supported navigation when order history is disabled', async ({
  page,
  context
}) => {
  const customer = orderingCustomers.find(item => item.id === 114);
  const origin = 'http://127.0.0.1:3036/en';
  await context.addCookies([cookie(customer)]);
  await stubMapTiles(page);
  await page.route(/\/api\/customer-ordering\/\?action=(review|place)$/, async route => {
    await route.fulfill({
      response: await route.fetch({
        headers: {...(await route.request().allHeaders()), origin: 'https://rosehouse.example.test'}
      })
    });
  });
  await page.goto(origin + '/checkout/');
  const main = page.getByRole('main');
  await main.getByLabel('Recipient name').fill('Mina');
  await main.getByLabel('Latitude').fill('29.59');
  await main.getByLabel('Longitude').fill('52.58');
  await main.getByRole('button', {name: 'Review order', exact: true}).click();
  await page
    .getByRole('button', {name: 'Place order', exact: true})
    .locator('visible=true')
    .click();
  await expect(main.getByRole('heading', {name: 'Order received'})).toBeVisible();
  await expect(main).toContainText('ORD-OFFLINE-114');
  await expect(main.getByRole('link', {name: 'View order'})).toHaveCount(0);
  await expect(main.getByRole('link', {name: 'Browse flowers'})).toBeVisible();
  const history = await context.request.get(new URL('/api/customer-orders/?page=1', origin).href);
  expect(history.status()).toBe(404);
});
