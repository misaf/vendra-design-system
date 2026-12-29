import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test.beforeEach(({page}) => openComponent(page, 'Checkbox'));

test('the label is the target; Space toggles it', async ({page}) => {
  const card = page.getByRole('checkbox', {name: 'Add a card'});
  await page.getByText('Add a card').click();
  await expect(card).toBeChecked();
  await expect(page.locator('output[data-test=agreed]')).toHaveText('true');
  await card.focus();
  await page.keyboard.press('Space');
  await expect(card).not.toBeChecked();
});

test('an error makes it invalid and describes it; required is exposed', async ({page}) => {
  const terms = page.getByRole('checkbox', {name: 'I accept the terms'});
  await expect(terms).toHaveAttribute('aria-invalid', 'true');
  await expect(terms).toHaveAccessibleDescription('Accept the terms to continue');
  await expect(terms).toHaveAttribute('required', '');
});

test('a hint describes it; disabled cannot change', async ({page}) => {
  const wrap = page.getByRole('checkbox', {name: 'Gift wrap'});
  await expect(wrap).toHaveAccessibleDescription('Free');
  await expect(wrap).toBeChecked();
  await expect(wrap).toBeDisabled();
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'Checkbox');
});

for (const lang of ['en', 'fa']) {
  test(`native focus, form value and caller utility overrides (${lang})`, async ({page}) => {
    await openComponent(page, 'Checkbox', lang);
    const card = page.getByRole('checkbox', {name: 'Add a card'});
    const label = page.locator('label.ag-check').filter({has: card});
    const form = page.locator('[data-test="selection-form"]');
    const submitted = () => form.evaluate(node => new FormData(node).get('card'));
    await expect(label).toHaveCSS('gap', '16px');
    await page.getByRole('button', {name: 'Focus card'}).click();
    await expect(card).toBeFocused();
    expect(await submitted()).toBeNull();
    await page.keyboard.press('Space');
    await expect(card).toBeChecked();
    expect(await submitted()).toBe('7');
    await page.keyboard.press('Space');
    expect(await submitted()).toBeNull();
  });
}

test('scaled TV geometry and forced-color error edges', async ({page}) => {
  const terms = page.getByRole('checkbox', {name: 'I accept the terms'});
  const box = page.locator('label.ag-check').filter({has: terms}).locator('.ag-check__box');
  await expect(box).toHaveCSS('width', '20px');
  await page.locator('html').evaluate(node => node.setAttribute('data-density', 'tv'));
  await expect(box).toHaveCSS('width', '30px');
  await page.emulateMedia({forcedColors: 'active'});
  await expect(box).toHaveCSS('border-top-style', 'dashed');
});
