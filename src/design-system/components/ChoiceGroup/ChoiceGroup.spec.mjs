import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';
import {choiceTile} from '../../../../e2e/helpers.mjs';

// ChoiceGroup and ChoiceTile: React Aria's radiogroup drawn as tiles.
test('one Tab stop; arrows move and select, skipping disabled tiles', async ({page}) => {
  await openComponent(page, 'ChoiceGroup');
  const group = page.getByRole('radiogroup', {name: 'Delivery time'});
  const morning = group.getByRole('radio', {name: 'Morning'});
  const evening = group.getByRole('radio', {name: 'Evening'});
  await expect(morning).toBeChecked();
  await expect(group.getByRole('radio', {name: 'Noon'})).toBeDisabled();
  await morning.focus();
  await page.keyboard.press('ArrowDown');
  await expect(evening).toBeFocused();
  await expect(evening).toBeChecked();
  await expect(page.locator('output[data-test=slot]')).toHaveText('evening');
  // The description is read after the name, not as part of it.
  await expect(evening).toHaveAccessibleDescription('17:00–20:00');
  // Tab leaves the group: one Tab stop for the whole set.
  await page.keyboard.press('Tab');
  expect(await group.evaluate(el => el.contains(document.activeElement))).toBe(false);
});

test('clicking a tile selects it', async ({page}) => {
  await openComponent(page, 'ChoiceGroup');
  await page.getByText('Evening').click();
  await expect(page.locator('output[data-test=slot]')).toHaveText('evening');
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'ChoiceGroup');
});

for (const lang of ['en', 'fa']) {
  test(`fixed columns, native refs, controlled form value and caller overrides (${lang})`, async ({
    page
  }) => {
    await openComponent(page, 'ChoiceGroup', lang);
    const group = page.getByRole('radiogroup', {name: 'Delivery time'});
    const morning = group.getByRole('radio', {name: 'Morning'});
    const evening = group.getByRole('radio', {name: 'Evening'});
    const tile = choiceTile(group, 'Morning');
    const form = page.locator('[data-test="slot-form"]');
    const selected = () => form.evaluate(node => new FormData(node).get('slot'));
    await expect(group).toHaveCSS('gap', '16px');
    await expect(tile).toHaveCSS('padding-inline-start', '32px');
    expect(
      await group.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)
    ).toBe(3);
    await page.getByRole('button', {name: 'Focus slot'}).click();
    await expect(page.locator('[data-test="group-tag"]')).toHaveText('DIV');
    await expect(morning).toBeFocused();
    expect(await selected()).toBe('morning');
    await page.keyboard.press('ArrowDown');
    await expect(evening).toBeChecked();
    expect(await selected()).toBe('evening');
    await page.keyboard.press('ArrowUp');
    await expect(morning).toBeChecked();
  });

  test(`auto-fill, size variants, validation and forced colors (${lang})`, async ({page}) => {
    await openComponent(page, 'ChoiceGroup', lang);
    await page.setViewportSize({width: 900, height: 800});
    const group = page.getByRole('radiogroup', {name: 'Bouquet size'});
    const small = group.getByRole('radio', {name: 'Small'});
    const smallTile = choiceTile(group, 'Small');
    const largeTile = choiceTile(group, 'Large');
    const columns = () =>
      group.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length);
    await expect(group).toHaveAccessibleDescription('Choose a size');
    await expect(group).toHaveAttribute('aria-invalid', 'true');
    await expect(group).toHaveAttribute('aria-errormessage', 'sizes-hint');
    await expect(group.getByRole('radio', {checked: true})).toHaveCount(0);
    await expect(smallTile).toHaveCSS('min-height', '44px');
    await expect(largeTile).toHaveCSS('min-height', '56px');
    await expect(smallTile.locator('.ag-choice__label')).toHaveCSS('font-size', '14px');
    await expect(largeTile.locator('.ag-choice__label')).toHaveCSS('font-size', '16px');
    expect(await columns()).toBe(2);
    await page.setViewportSize({width: 320, height: 800});
    expect(await columns()).toBe(1);
    await page.getByRole('button', {name: 'Focus size'}).click();
    await expect(page.locator('[data-test="group-tag"]')).toHaveText('FIELDSET');
    await expect(small).toBeFocused();
    await page.keyboard.press('Space');
    await expect(small).toBeChecked();
    await page.emulateMedia({forcedColors: 'active'});
    await expect(largeTile).toHaveCSS('border-top-style', 'dashed');
    await expect(smallTile).toHaveCSS('border-top-style', 'solid');
  });
}
