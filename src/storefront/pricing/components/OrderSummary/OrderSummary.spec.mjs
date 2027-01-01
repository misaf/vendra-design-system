import {test, expect} from '@playwright/test';
import {
  expectStorefrontAccessible,
  openStorefrontComponent
} from '../../../../../e2e/component-test.mjs';

test('a titled list of lines, linked where they have a page, then the sums', async ({page}) => {
  await openStorefrontComponent(page, 'OrderSummary');
  await expect(page.getByRole('heading', {level: 2})).toHaveText('Your order');
  await expect(page.getByRole('listitem')).toHaveCount(2);
  await expect(page.getByRole('link', {name: 'Lavender Whisper'})).toHaveAttribute(
    'href',
    '#product'
  );
  await expect(page.locator('.ag-osum').first().locator('dt')).toHaveText(['Subtotal', 'Total']);
  await expect(page.locator('.ag-osum__sum--strong dd')).toHaveText('2,480,000 Toman');
});

test('passes axe in English and Persian', async ({page}) => {
  await expectStorefrontAccessible(page, 'OrderSummary');
});

test('disclosure preserves visible totals and reveals localized titles', async ({page}) => {
  await openStorefrontComponent(page, 'OrderSummary', 'fa');
  const summary = page.locator('.ag-osum').last();
  await expect(summary.locator('dd')).toHaveText('100 Toman');
  const name = summary.locator('.ag-osum__name');
  await expect(name).toBeHidden();
  await summary.locator('summary').press('Enter');
  await expect(name).toBeVisible();
  await expect(name).toHaveAttribute('dir', 'auto');
});
