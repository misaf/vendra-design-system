import {test, expect} from '@playwright/test';
import {
  expectStorefrontAccessible,
  openStorefrontComponent
} from '../../../../../e2e/component-test.mjs';

test('the card number in groups of four, left to right; copy gives the bare digits', async ({
  page,
  context
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openStorefrontComponent(page, 'PaymentCard', 'fa');
  const number = page.locator('.ag-pay__num');
  await expect(number).toHaveText('6037 9912 3456 7890');
  await expect(number).toHaveAttribute('dir', 'ltr');
  await page.getByRole('button', {name: 'کپی'}).click();
  await expect(page.locator('output[data-test=copied]')).toHaveText('6037991234567890');
  await expect(page.getByRole('button', {name: 'کپی شد'})).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('6037991234567890');
});

test('holder, bank and amount as a description list', async ({page}) => {
  await openStorefrontComponent(page, 'PaymentCard');
  await expect(page.locator('dt')).toHaveText(['Card holder', 'Bank', 'Amount']);
  await expect(page.locator('dd')).toHaveText(['Vendra Florist', 'Melli', '4,600,000 Toman']);
});

test('passes axe in English and Persian', async ({page}) => {
  await expectStorefrontAccessible(page, 'PaymentCard');
});

for (const succeeds of [true, false]) {
  test(`clipboard fallback reports success only when copy succeeds (${succeeds})`, async ({
    page
  }) => {
    await page.addInitScript(succeeds => {
      Object.defineProperty(navigator, 'clipboard', {value: undefined});
      document.execCommand = () => succeeds;
    }, succeeds);
    await openStorefrontComponent(page, 'PaymentCard');
    await page.getByRole('button', {name: 'Copy'}).click();
    await expect(page.locator('output[data-test=copied]')).toHaveText(
      succeeds ? '6037991234567890' : ''
    );
    await expect(page.getByRole('button', {name: succeeds ? 'Copied' : 'Copy'})).toBeVisible();
    if (succeeds) await expect(page.getByRole('button', {name: 'Copy', exact: true})).toBeVisible();
  });
}
