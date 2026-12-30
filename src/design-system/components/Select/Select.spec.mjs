import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

// React Aria's Select: a button and a listbox.
test('keyboard opens, skips disabled options, chooses and returns focus', async ({page}) => {
  await openComponent(page, 'Select');
  const trigger = page.locator('#city');
  await expect(trigger).toHaveText('Choose a city');
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  const list = page.getByRole('listbox');
  await expect(list).toBeVisible();
  await expect(page.getByRole('option', {name: 'Qom'})).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(list).toBeHidden();
  await expect(page.locator('output[data-test=city]')).toHaveText('Shiraz');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveText('Shiraz');
  await trigger.click();
  await page.keyboard.press('Escape');
  await expect(list).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'Select');
});

for (const lang of ['en', 'fa']) {
  test(`${lang}: form values, ref, validation, caller defaults and TV popup`, async ({page}) => {
    await openComponent(page, 'Select', lang);
    const city = page.locator('#city');
    const field = page.locator('.ag-select').filter({has: city});
    const form = page.locator('[data-test="select-form"]');
    const entries = () => form.evaluate(node => Object.fromEntries(new FormData(node)));
    await expect(field).toHaveCSS('gap', '16px');
    await expect(field).toHaveCSS('max-width', '360px');
    await expect(city).toHaveAttribute('aria-describedby', 'city-hint');
    await expect(form.locator('select[name="city"]')).toHaveAttribute(
      'autocomplete',
      'address-level2'
    );
    expect((await entries()).zone).toBe('north');
    await page.getByRole('button', {name: 'Focus city'}).click();
    await expect(city).toBeFocused();
    await city.click();
    await expect(page.getByRole('option', {name: 'Qom'})).toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('option', {name: 'Tehran'}).click();
    await expect(city).toHaveText('Tehran');
    await expect(city).toBeFocused();
    expect(await entries()).toMatchObject({city: 'Tehran', zone: 'north'});
    await expect(page.locator('#external')).toHaveAttribute('aria-describedby', 'outside-error');
    await expect(page.locator('#external')).toHaveClass(/ag-input--error/);
    await expect(page.locator('#disabled')).toBeDisabled();
    const zone = page.locator('#zone');
    await zone.click();
    const popup = page.locator('.ag-select__popover');
    await expect(popup).toHaveAttribute('data-density', 'tv');
    const south = page.getByRole('option', {name: 'South'});
    await expect(south).toHaveCSS('min-height', '64px');
    await south.click();
    await expect(zone).toHaveText('South');
    await expect(page.locator('[data-test="zone"]')).toHaveText('south');
    expect(await entries()).toMatchObject({city: 'Tehran', zone: 'south'});
    await page.emulateMedia({forcedColors: 'active'});
    await zone.focus();
    await page.keyboard.press('ArrowDown');
    const focused = page.getByRole('listbox').locator('[data-focused]');
    await expect(focused).toHaveCSS('forced-color-adjust', 'none');
    await page.keyboard.press('Escape');
    await expect(zone).toBeFocused();
  });
}
