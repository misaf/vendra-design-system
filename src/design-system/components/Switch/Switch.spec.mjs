import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('a named switch that toggles by click, Space and its label', async ({page}) => {
  await openComponent(page, 'Switch');
  const stock = page.getByRole('switch', {name: 'In stock only'});
  await expect(stock).not.toBeChecked();
  await page.getByText('In stock only').click();
  await expect(stock).toBeChecked();
  await expect(page.locator('output[data-test=on]')).toHaveText('true');
  await stock.focus();
  await page.keyboard.press('Space');
  await expect(stock).not.toBeChecked();
});

test('disabled keeps its state and cannot change', async ({page}) => {
  await openComponent(page, 'Switch');
  const sms = page.getByRole('switch', {name: 'SMS reminders'});
  await expect(sms).toBeChecked();
  await expect(sms).toBeDisabled();
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'Switch');
});

for (const lang of ['en', 'fa']) {
  test(`${lang}: native input ref, form values, caller overrides and mirrored thumb`, async ({
    page
  }) => {
    await openComponent(page, 'Switch', lang);
    await page.emulateMedia({reducedMotion: 'reduce'});
    const stock = page.getByRole('switch', {name: 'In stock only'});
    const root = page.locator('label.ag-switch').filter({has: stock});
    const thumb = root.locator('.ag-switch__thumb');
    const form = page.locator('[data-test="switch-form"]');
    const entries = () => form.evaluate(node => Object.fromEntries(new FormData(node)));
    await expect(root).toHaveCSS('max-width', '320px');
    await expect(root).toHaveCSS('gap', '16px');
    expect(await entries()).toEqual({news: 'yes'});
    const x = (await thumb.boundingBox()).x;
    await page.getByRole('button', {name: 'Focus switch'}).click();
    await expect(stock).toBeFocused();
    await page.keyboard.press('Space');
    await expect(stock).toBeChecked();
    await expect
      .poll(async () => Math.sign((await thumb.boundingBox()).x - x))
      .toBe(lang === 'fa' ? -1 : 1);
    expect(await entries()).toEqual({stock: '1', news: 'yes'});
    const news = page.getByRole('switch', {name: 'News'});
    await page.locator('label.ag-switch').filter({has: news}).locator('.ag-switch__track').click();
    await expect(news).not.toBeChecked();
    expect(await entries()).toEqual({stock: '1'});
    await page.emulateMedia({forcedColors: 'active'});
    await expect(root.locator('.ag-switch__track')).toHaveCSS('forced-color-adjust', 'none');
    const tv = page.locator('[data-density="tv"] label.ag-switch');
    expect(await tv.evaluate(node => parseFloat(getComputedStyle(node).minHeight))).toBeGreaterThan(
      0
    );
  });
}
