import {expect, test} from '@playwright/test';
import {customerBags} from './customer-bag-fixture.mjs';

const origin = 'http://127.0.0.1:3036';
const base = process.env.VF_BASE_PATH || '';
const bagUrl = origin + base + '/en/bag/';
const productUrl = origin + base + '/en/product/PRICED-en/';

test('live bag and header follow the current customer across reload and browser history', async ({
  context,
  page
}) => {
  const [first, second] = customerBags;
  const header = page.getByRole('banner');
  const bag = page.getByRole('main');
  const count = ({quantity}) =>
    header.getByRole('link', {name: `Bag, ${quantity} items`, exact: true});

  async function switchSession(customer) {
    // Replace the session cookie in the same context to emulate a switch in another tab.
    await context.addCookies([
      {
        name: '__Host-vendra-customer-session',
        value: customer.sessionId,
        domain: '127.0.0.1',
        path: '/',
        secure: true,
        httpOnly: true,
        sameSite: 'Lax'
      }
    ]);
  }

  async function expectSecondBag() {
    await expect(page).toHaveURL(bagUrl);
    await expect(count(second)).toBeVisible();
    await expect(bag.locator('.ag-line__name').filter({hasText: second.item})).toBeVisible();
    await expect(bag.locator('.ag-qty__val')).toHaveValue(String(second.quantity));
    await expect(bag.locator('.ag-line__name').filter({hasText: first.item})).toHaveCount(0);
    await expect(count(first)).toHaveCount(0);
  }

  await switchSession(first);
  await page.goto(bagUrl);
  await expect(count(first)).toBeVisible();
  await expect(bag.locator('.ag-line__name').filter({hasText: first.item})).toBeVisible();

  await page.goto(productUrl);
  await expect(count(first)).toBeVisible();
  await switchSession(second);

  await page.goBack();
  await expectSecondBag();
  await page.reload();
  await expectSecondBag();

  await page.goForward();
  await expect(page).toHaveURL(productUrl);
  await expect(count(second)).toBeVisible();
  await expect(count(first)).toHaveCount(0);
  await count(second).click();
  await expectSecondBag();
});
