import {expect, test} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {historyCustomers} from './customer-bag-fixture.mjs';
import {scanAxe} from '../helpers.mjs';

const output = 'e2e/test-results/orders-parity';
function cookie(customer) {
  return {
    name: '__Host-vendra-customer-session',
    value: customer.sessionId,
    domain: '127.0.0.1',
    path: '/',
    secure: true,
    httpOnly: true,
    sameSite: 'Lax'
  };
}

async function capture(page, name, live) {
  mkdirSync(output, {recursive: true});
  for (const width of [390, 1280]) {
    await page.setViewportSize({width, height: 900});
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: output + '/' + name + '-' + width + '.png',
      animations: 'disabled'
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    if (live) expect(await scanAxe(page, {restoreBottomBar: true}), name + ' ' + width).toEqual([]);
  }
}

for (const lang of ['en', 'fa']) {
  const fa = lang === 'fa';
  const t = (en, persian) => (fa ? persian : en);
  const live = 'http://127.0.0.1:' + (fa ? 3045 : 3044) + '/' + lang;
  const demo = 'http://127.0.0.1:' + (fa ? 3040 : 3041) + '/' + lang;
  const customer = historyCustomers[fa ? 1 : 0];
  const orderNumber = index => 'ORD-HISTORY-' + customer.id + '-' + index;
  const orderId = index => customer.id * 10 + 5 - index;

  test('authenticated paginated history and tracking in ' + lang, async ({page, context}) => {
    await context.addCookies([cookie(customer)]);
    await page.goto(live + '/account/');
    const main = page.getByRole('main');
    const cards = main.locator('.vf-account-order-body');
    await expect(cards).toHaveCount(3);
    await expect(cards.first()).toContainText(orderNumber(0));
    await expect(cards.first()).toContainText(t('Pending', 'در انتظار'));
    await expect(cards.first()).toContainText(t('250,000 Toman', '۲۵۰٬۰۰۰ تومان'));
    await expect(page.locator('html')).toHaveAttribute('dir', fa ? 'rtl' : 'ltr');
    await capture(page, 'laravel-history-' + lang, true);
    await main.getByRole('button', {name: t('Next page', 'صفحهٔ بعد')}).evaluate(button => {
      button.click();
      button.click();
    });
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toContainText(orderNumber(3));
    await expect(cards.last()).toContainText(t('Status unavailable', 'وضعیت در دسترس نیست'));
    await main.getByRole('button', {name: t('Previous page', 'صفحهٔ قبل')}).click();
    await expect(cards).toHaveCount(3);

    await cards.nth(1).getByRole('link').click();
    await expect(page).toHaveURL(new RegExp('/track/\\?order=' + orderId(1) + '$'));
    await expect(main.locator('.vf-track-header')).toContainText(orderNumber(1));
    await expect(main.locator('.ag-otl__step[aria-current="step"]')).toContainText(
      t('Confirmed', 'تأیید شده')
    );
    await expect(main.locator('.vf-track-summary')).toContainText(t('Garden roses', 'رزهای باغی'));
    await expect(main.locator('.vf-track-summary')).toContainText(
      t('250,000 Toman', '۲۵۰٬۰۰۰ تومان')
    );
    await expect(main).not.toContainText('Private reference');
    await expect(main).not.toContainText('Private recipient');
    await expect(main).not.toContainText('Private message');
    await expect(main.locator('.vf-track-photo')).toHaveCount(0);
    await capture(page, 'laravel-tracking-' + lang, true);

    for (const [index, status] of [
      [0, t('Pending', 'در انتظار')],
      [2, t('Completed', 'تکمیل شده')],
      [3, t('Cancelled', 'لغو شده')],
      [4, t('Status unavailable', 'وضعیت در دسترس نیست')]
    ]) {
      await page.goto(live + '/track/?order=' + orderId(index));
      await expect(main.locator('.vf-track-header')).toContainText(orderNumber(index));
      await expect(main.locator('.vf-track-header')).toContainText(status);
      if (index === 0) await expect(main.locator('[aria-current="step"]')).toContainText(status);
      if (index === 2) {
        await expect(main.locator('.ag-otl__step--done')).toHaveCount(3);
        await expect(main.locator('time[datetime="2026-12-22"]')).toBeVisible();
      }
      if (index >= 3) await expect(main.locator('.ag-otl')).toHaveCount(0);
    }

    await page.goto(live + '/track/?order=' + orderId(1));
    await expect(main).toContainText(orderNumber(1));
    await context.addCookies([cookie(historyCustomers[fa ? 0 : 1])]);
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(main).toContainText(t('This order is unavailable.', 'این سفارش در دسترس نیست.'));
    await expect(main).not.toContainText(orderNumber(1));
    await expect(main.locator('.vf-track-summary')).toHaveCount(0);
    await context.addCookies([cookie({sessionId: 'f'.repeat(64)})]);
    await page.reload();
    await expect(main).toContainText(
      t('Sign in to see your orders.', 'برای مشاهده سفارش‌ها وارد حساب خود شوید.')
    );
    await expect(main.locator('.vf-track-header')).toHaveCount(0);
  });

  test('demo order history and legacy tracking presentation in ' + lang, async ({page}) => {
    await page.addInitScript(() => {
      localStorage.setItem('vf-account-phone', '09125649438');
      localStorage.setItem('vf-consent', 'essential');
    });
    await page.goto(demo + '/account/');
    const main = page.getByRole('main');
    const cards = main.locator('.vf-account-order-body');
    await expect(cards.first()).toBeVisible();
    await expect(main).toContainText('VN-10522');
    await capture(page, 'demo-history-' + lang, false);
    await page.goto(demo + '/track/VN-10522/');
    await expect(main.locator('.vf-track-header')).toBeVisible();
    await expect(main.locator('.ag-otl')).toBeVisible();
    await capture(page, 'demo-tracking-' + lang, false);
  });
}

test('empty, missing, guest, disabled and failed order reads stay distinct', async ({
  page,
  context
}) => {
  const live = 'http://127.0.0.1:3044/en';
  const main = page.getByRole('main');
  await page.goto(live + '/track/');
  await expect(main).toContainText('Sign in to see your orders.');
  await context.addCookies([cookie(historyCustomers[2])]);
  await page.reload();
  await expect(main).toContainText('Choose an order from your account');
  await main.getByRole('link', {name: 'Back to account'}).click();
  await expect(main).toContainText('You haven’t placed any orders yet.');
  await page.goto(live + '/track/?order=1&order=2');
  await expect(main).toContainText('This order is unavailable.');
  await context.addCookies([cookie(historyCustomers[0])]);
  let attempt = 0;
  await page.route(/\/api\/customer-orders\/\?/, async route => {
    attempt++;
    if (attempt === 1) return route.fulfill({status: 502});
    if (attempt === 2)
      return route.fulfill({
        json: {
          customerId: historyCustomers[1].id,
          expiresAt: new Date(Date.now() + 60000).toISOString(),
          orders: [
            {
              id: 1,
              number: 'ORD-FOREIGN',
              status: 'pending',
              currencyCode: 'IRT',
              totalAmount: 100,
              placedAt: null
            }
          ],
          hasNext: false
        }
      });
    await route.continue();
  });
  await page.goto(live + '/account/');
  await expect(main.getByRole('alert')).toContainText('We couldn’t load your orders.');
  await main.getByRole('button', {name: 'Try again'}).click();
  await expect(main.getByRole('alert')).toContainText('We couldn’t load your orders.');
  await expect(main).not.toContainText('ORD-FOREIGN');
  await main.getByRole('button', {name: 'Try again'}).click();
  await expect(main.locator('.vf-account-order-body')).toHaveCount(3);
  await page.goto('http://127.0.0.1:3036/en/track/');
  await expect(main).toContainText('This feature is currently unavailable.');
  await expect(main.locator('.vf-track-summary')).toHaveCount(0);
});
