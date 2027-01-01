import {test, expect} from '@playwright/test';
import {
  expectStorefrontAccessible,
  openStorefrontComponent
} from '../../../../../e2e/component-test.mjs';

test('a bag row changes quantity and removes itself', async ({page}) => {
  await openStorefrontComponent(page, 'LineItem');
  await expect(page.locator('.ag-line__price').first()).toHaveText('2400000 Toman');
  await page.getByRole('button', {name: 'More'}).click();
  await expect(page.locator('.ag-line__price').first()).toHaveText('4800000 Toman');
  await expect(page.getByRole('button', {name: 'More'})).toBeDisabled();
  await page.getByRole('button', {name: 'Remove'}).first().click();
  await expect(page.getByText('Lavender Whisper')).toHaveCount(0);
});

test('a summary row shows ×quantity; an unavailable one hides its price and says so', async ({
  page
}) => {
  await openStorefrontComponent(page, 'LineItem');
  await expect(page.locator('.ag-line--sm .ag-line__qty')).toHaveText('×2');
  const gone = page.locator('.ag-line--unavailable');
  await expect(gone).toContainText('No longer available');
  await expect(gone.locator('.ag-line__price')).toHaveCount(0);
  await expect(gone).toHaveAttribute('aria-busy', 'true');
  await expect(gone.getByRole('button', {name: 'Remove'})).toBeEnabled();
});

test('built-in wording follows the page language', async ({page}) => {
  await openStorefrontComponent(page, 'LineItem', 'fa');
  await expect(page.getByText('دیگر موجود نیست')).toBeVisible();
  await expect(page.getByRole('button', {name: 'حذف'}).first()).toBeVisible();
});

test('passes axe in English and Persian', async ({page}) => {
  await expectStorefrontAccessible(page, 'LineItem');
});

test('narrow busy row keeps the amount beneath the details and disables mutations', async ({
  page
}) => {
  await openStorefrontComponent(page, 'LineItem', 'fa');
  const row = page.locator('.ag-line').last();
  await expect(row.locator('.ag-line__name')).toHaveAttribute('dir', 'auto');
  await expect(row.getByRole('button', {name: 'حذف'})).toBeDisabled();
  await expect(row.locator('.ag-line__end')).toHaveCSS('grid-row-start', '2');
  await expect(row.locator('.ag-line__price')).toHaveText('100 Toman');
});
