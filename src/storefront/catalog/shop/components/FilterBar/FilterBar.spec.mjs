import {test, expect} from '@playwright/test';
import {
  expectStorefrontAccessible,
  openStorefrontComponent
} from '../../../../../../e2e/component-test.mjs';

for (const [lang, group, remove, clear] of [
  ['en', 'Active filters', 'Remove {label}', 'Clear all'],
  ['fa', 'فیلترهای فعال', 'حذف {label}', 'پاک کردن همه']
])
  test(`each filter is a named remove button; focus stays in the row (${lang})`, async ({page}) => {
    await openStorefrontComponent(page, 'FilterBar', lang);
    const bar = page.getByRole('group', {name: group});
    const removeButton = label => bar.getByRole('button', {name: remove.replace('{label}', label)});
    await expect(bar).toHaveAttribute('id', 'filters-example');
    await expect(bar).toHaveCSS('gap', '16px');
    await expect(bar).toHaveCSS('max-width', '420px');
    await page.getByRole('button', {name: 'Read filter ref'}).click();
    await expect(page.locator('[data-test="ref"]')).toHaveText('filters-example');
    await expect(bar.getByRole('button')).toHaveCount(4);
    await expect(removeButton('Anniversary')).not.toHaveAttribute('aria-pressed');
    // The filter now in the removed one's place takes focus.
    await removeButton('Under 3M').click();
    await expect(removeButton('In stock only')).toBeFocused();
    // After the last filter, "Clear all" is in its place.
    await page.keyboard.press('Enter');
    await expect(bar.getByRole('button', {name: clear})).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(bar).toHaveCount(0);
    await expect(page.locator('[data-test="events"]')).toHaveText(
      JSON.stringify([
        {event: 'filter', filter_id: 'price', action: 'remove'},
        {event: 'filter', filter_id: 'stock', action: 'remove'},
        {event: 'filter', action: 'clear'}
      ])
    );
    await page.getByRole('button', {name: 'Read filter ref'}).click();
    await expect(page.locator('[data-test="ref"]')).toHaveText('');
  });

test('a label prop names the group; without onClearAll there is no "Clear all"', async ({page}) => {
  await openStorefrontComponent(page, 'FilterBar');
  const flowers = page.getByRole('group', {name: 'Flowers'});
  await expect(flowers.getByRole('button')).toHaveText(['Roses']);
});

test('passes axe in English and Persian', async ({page}) => {
  await expectStorefrontAccessible(page, 'FilterBar');
});
