import {test, expect} from '@playwright/test';
import {
  expectStorefrontAccessible,
  openStorefrontComponent
} from '../../../../../../e2e/component-test.mjs';

test('edit and delete are named after the address; the default is marked', async ({page}) => {
  await openStorefrontComponent(page, 'AddressCard');
  await expect(page.getByText('Default', {exact: true})).toBeVisible();
  await page.getByRole('button', {name: 'Edit Home'}).click();
  await expect(page.locator('output[data-test=action]')).toHaveText('edit home');
  await page.getByRole('button', {name: 'Delete Home'}).click();
  await expect(page.locator('output[data-test=action]')).toHaveText('delete home');
  await page.getByRole('button', {name: 'Set as default'}).click();
  await expect(page.locator('output[data-test=action]')).toHaveText('default office');
});

test('the phone stays left to right; names follow the page language', async ({page}) => {
  await openStorefrontComponent(page, 'AddressCard', 'fa');
  await expect(page.getByText('0912 564 9438')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByRole('button', {name: 'ویرایش Home'})).toBeVisible();
});

test('passes axe in English and Persian', async ({page}) => {
  await expectStorefrontAccessible(page, 'AddressCard');
});

test('retains the shared default card surface', async ({page}) => {
  await openStorefrontComponent(page, 'AddressCard');
  const card = page.locator('.ag-addr').first();
  await expect(card).toHaveClass(/ag-card/);
  await expect(card).toHaveCSS('border-top-style', 'solid');
  expect(
    await card.evaluate(element => {
      const probe = document.createElement('span');
      Object.assign(probe.style, {
        backgroundColor: 'var(--surface-card)',
        borderColor: 'var(--border-subtle)',
        borderRadius: 'var(--radius-md)'
      });
      element.append(probe);
      const actual = getComputedStyle(element);
      const expected = getComputedStyle(probe);
      const result = ['backgroundColor', 'borderTopColor', 'borderTopLeftRadius'].every(
        property => actual[property] === expected[property]
      );
      probe.remove();
      return result;
    })
  ).toBe(true);
});
