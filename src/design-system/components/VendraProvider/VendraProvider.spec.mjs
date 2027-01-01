import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test("navigate makes the components' links client-side", async ({page}) => {
  await openComponent(page, 'VendraProvider');
  const url = page.url();
  await expect(page.getByRole('link', {name: 'Shop'})).toHaveAttribute('href', '/base/shop');
  await page.getByRole('link', {name: 'Shop'}).click();
  await expect(page.locator('output[data-test=path]')).toHaveText('/shop');
  expect(page.url()).toBe(url);
});

test('locale picks the built-in wording, and messages override it', async ({page}) => {
  await openComponent(page, 'VendraProvider');
  await expect(page.getByRole('button', {name: 'بستن پیام', exact: true})).toBeVisible();
});

test('messages prefer the exact locale, then the base language and English', async ({page}) => {
  await openComponent(page, 'VendraProvider');
  for (const [notice, closeLabel] of [
    ['pt-BR', 'Fechar aviso'],
    ['pt-PT', 'Fechar mensagem'],
    ['pt-AO', 'Fechar'],
    ['it-IT', 'Dismiss'],
    ['Aviso', 'Dispensar']
  ]) {
    const alert = page.getByRole('status').filter({hasText: notice});
    await expect(alert.getByRole('button', {name: closeLabel, exact: true})).toBeVisible();
  }
  await expect(page.getByRole('button', {name: 'Retirar disponíveis'})).toBeVisible();
  await expect(page.getByRole('button', {name: 'Limpar filtros'})).toBeVisible();
});

test('onEvent receives the events the components report, in the contract’s shape', async ({
  page
}) => {
  await openComponent(page, 'VendraProvider');
  const events = async () =>
    JSON.parse(await page.locator('output[data-test=events]').textContent());
  await page.getByRole('button', {name: 'Remove occasion'}).click();
  await page.getByRole('button', {name: 'Clear all'}).click();
  await page.getByRole('button', {name: 'فا'}).click();
  // Pressing the language already chosen changes nothing, so it reports nothing.
  await page.getByRole('button', {name: 'فا'}).click();
  expect(await events()).toEqual([
    {event: 'filter', filter_id: 'occasion', action: 'remove'},
    {event: 'filter', action: 'clear'},
    {event: 'language_switch', to: 'fa'}
  ]);
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'VendraProvider');
});

test('nested providers inherit contexts and override only supplied configuration', async ({
  page
}) => {
  await openComponent(page, 'VendraProvider');
  const inherited = page.locator('[data-test=inherited]');
  await expect(inherited.locator('[data-test=context]')).toHaveText(
    JSON.stringify({density: 'tv', languages: ['fa']})
  );
  await expect(inherited.getByRole('button', {name: 'بستن پیام داخلی'})).toBeVisible();
  const overridden = page.locator('[data-test=overridden]');
  await expect(overridden.locator('[data-test=context]')).toHaveText(
    JSON.stringify({density: 'compact', languages: ['en']})
  );
  await expect(overridden.getByRole('button', {name: 'Dismiss'})).toBeVisible();
});
