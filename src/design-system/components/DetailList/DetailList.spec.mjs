import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('a description list of its rows, skipping empty ones', async ({page}) => {
  await openComponent(page, 'DetailList');
  await expect(page.locator('dl dt')).toHaveText(['Order', 'Delivery', 'Total']);
  await expect(page.locator('dl dd')).toHaveText([
    'VN-10522',
    'Tomorrow, 09:00–12:00',
    '4,600,000 Toman'
  ]);
  await expect(page.locator('dt .ag-icon')).toHaveAttribute('aria-hidden', 'true');
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'DetailList');
});

for (const lang of ['en', 'fa']) {
  test(`icon indentation and long values follow logical direction (${lang})`, async ({page}) => {
    await page.setViewportSize({width: 320, height: 800});
    await openComponent(page, 'DetailList', lang);
    const delivery = page.locator('.ag-dl__row--icon .ag-dl__value');
    const order = page.locator('.ag-dl__value').first();
    await expect(order).toHaveCSS('margin-inline-start', '0px');
    expect(
      await delivery.evaluate(element => {
        const probe = document.createElement('span');
        probe.style.marginInlineStart = 'calc(18px + var(--space-2))';
        element.append(probe);
        const actual = getComputedStyle(element);
        const result =
          actual.marginInlineStart === getComputedStyle(probe).marginInlineStart &&
          actual.marginInlineEnd === '0px';
        probe.remove();
        return result;
      })
    ).toBe(true);
    await page.getByRole('button', {name: 'Show long reference'}).click();
    const reference = page.locator('.ag-dl__value').last();
    await expect(reference.locator('span')).toHaveAttribute('dir', 'ltr');
    await expect(reference).toHaveCSS('overflow-wrap', 'anywhere');
    expect(await reference.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(
      true
    );
  });
}

test('forwards list refs, DOM attributes, utility overrides and print pagination', async ({
  page
}) => {
  await openComponent(page, 'DetailList');
  const list = page.locator('[data-test="details"]');
  await expect(list).toHaveAttribute('id', 'custom-details');
  await expect(list).toHaveAttribute('aria-describedby', 'details-description');
  await expect(list).toHaveCSS('margin-inline-start', '3px');
  expect(
    await list.evaluate(element => {
      const probe = document.createElement('span');
      probe.style.gap = 'var(--space-4)';
      element.append(probe);
      const result = getComputedStyle(element).gap === getComputedStyle(probe).gap;
      probe.remove();
      return result;
    })
  ).toBe(true);
  await page.getByRole('button', {name: 'Check details ref'}).click();
  await expect(list).toHaveAttribute('data-ref', 'ready');
  await page.emulateMedia({media: 'print'});
  await expect(list).toHaveCSS('break-inside', 'avoid');
});
