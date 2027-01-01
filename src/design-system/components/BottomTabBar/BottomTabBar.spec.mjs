import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('a named navigation of links and buttons; the current one is marked', async ({page}) => {
  await openComponent(page, 'BottomTabBar');
  const bar = page.getByRole('navigation', {name: 'Main'});
  await expect(bar.getByRole('listitem')).toHaveCount(4);
  await expect(bar.getByRole('link', {name: 'Home'})).toHaveAttribute('aria-current', 'page');
  await expect(bar.getByRole('link', {name: /Bag/})).toContainText('2');
  await bar.getByRole('button', {name: 'Menu'}).click();
  await expect(page.locator('output[data-test=opened]')).toHaveText('menu');
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'BottomTabBar');
});

for (const lang of ['en', 'fa']) {
  test(`equal mobile destinations, logical badge and keyboard activation (${lang})`, async ({
    page
  }) => {
    await page.setViewportSize({width: 320, height: 720});
    await openComponent(page, 'BottomTabBar', lang);
    const bar = page.getByRole('navigation', {name: 'Main'});
    const widths = await bar
      .getByRole('listitem')
      .evaluateAll(items => items.map(item => item.getBoundingClientRect().width));
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
    const icon = bar.getByRole('link', {name: /Bag/}).locator('.ag-tabbar__icon');
    const badge = icon.locator('.ag-tabbar__count');
    const inset = await badge.evaluate(
      (element, direction) => getComputedStyle(element)[direction === 'fa' ? 'left' : 'right'],
      lang
    );
    expect(inset).toBe('-10px');
    const external = page.getByRole('navigation', {name: 'External'});
    await expect(external.getByRole('link', {name: 'Zero'})).toHaveAttribute(
      'rel',
      'noopener noreferrer'
    );
    await expect(
      external.getByRole('link', {name: 'Zero'}).locator('.ag-tabbar__count')
    ).toHaveCount(0);
    await expect(external.getByRole('link', {name: /Localized/})).toHaveAttribute(
      'rel',
      'nofollow'
    );
    await expect(external.locator('.ag-tabbar__count')).toHaveText('۰');
    const action = external.getByRole('button', {name: 'Action'});
    await expect(action).toHaveAttribute('aria-current', 'page');
    await action.focus();
    await page.keyboard.press('Space');
    await expect(page.locator('output[data-test=opened]')).toHaveText('action');
    await page.emulateMedia({media: 'print'});
    await expect(bar).toBeHidden();
  });
}
