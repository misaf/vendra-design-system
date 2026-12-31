import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('polite is a status, assertive an alert; both stay off screen', async ({page}) => {
  await openComponent(page, 'LiveRegion');
  const status = page.locator('#bag-status');
  await expect(status).toHaveAttribute('role', 'status');
  await expect(status).toHaveAttribute('aria-live', 'polite');
  await expect(status).toHaveAttribute('aria-atomic', 'true');
  const errors = page.locator('#errors');
  await expect(errors).toHaveAttribute('role', 'alert');
  await expect(errors).toHaveAttribute('aria-live', 'assertive');
  await expect(errors).toHaveAttribute('aria-atomic', 'false');
  await expect(errors).toHaveAttribute('aria-relevant', 'additions text');
  await expect(errors).toHaveAttribute('data-ref-tag', 'DIV');
  await expect(errors).toHaveAttribute('data-test', 'error-region');
  await expect(errors).toHaveClass(/custom-region/);
  await expect(errors).toHaveAttribute('style', 'color: inherit;');
  for (const region of [status, errors]) {
    await expect(region).toHaveCSS('position', 'absolute');
    await expect(region).toHaveCSS('width', '1px');
    await expect(region).toHaveCSS('height', '1px');
    await expect(region).toHaveCSS('overflow', 'hidden');
    await expect(region).toHaveCSS('clip-path', 'inset(50%)');
  }
});

test('stays mounted and changes its text to announce', async ({page}) => {
  for (const lang of ['en', 'fa']) {
    await openComponent(page, 'LiveRegion', lang);
    const status = page.locator('#bag-status');
    const add = page.getByRole('button', {name: lang === 'fa' ? 'افزودن به سبد' : 'Add to bag'});
    const clear = page.getByRole('button', {name: lang === 'fa' ? 'پاک کردن' : 'Clear'});
    const message = lang === 'fa' ? '1 در سبد خرید' : '1 in your bag';
    await expect(status).toHaveText('');
    const region = await status.elementHandle();
    await add.click();
    await expect(status).toHaveText(message);
    await clear.click();
    await expect(status).toHaveText('');
    await add.click();
    await expect(status).toHaveText(message);
    expect(await status.evaluate((node, original) => node === original, region)).toBe(true);
    await expect(add).toBeFocused();
  }
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'LiveRegion');
});
