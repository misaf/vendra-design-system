import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('variant and padding; other props reach the element', async ({page}) => {
  await openComponent(page, 'Card');
  await expect(page.locator('[data-test=default]')).toHaveCSS('padding-top', '24px');
  const sunken = page.locator('[data-test=sunken]');
  await expect(sunken).toHaveClass(/ag-card--sunken/);
  await expect(sunken).toHaveCSS('padding-top', '16px');
  await expect(page.getByRole('region', {name: 'Summary'})).toHaveCSS('padding-top', '8px');
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'Card');
});

for (const lang of ['en', 'fa']) {
  test(`all three variants retain semantic surfaces (${lang})`, async ({page}) => {
    await openComponent(page, 'Card', lang);
    for (const [variant, background, border, shadow] of [
      ['default', 'var(--surface-card)', 'var(--border-subtle)', 'none'],
      ['sunken', 'var(--surface-sunken)', 'transparent', 'none'],
      ['raised', 'var(--surface-card)', 'transparent', 'var(--shadow-md)']
    ]) {
      const card = page.locator(`[data-test="${variant}"]`);
      await expect(card).toHaveCSS('border-top-style', 'solid');
      const matches = await card.evaluate(
        (element, [background, border, shadow]) => {
          const probe = document.createElement('span');
          Object.assign(probe.style, {
            backgroundColor: background,
            borderColor: border,
            boxShadow: shadow,
            borderRadius: 'var(--radius-md)',
            borderWidth: 'var(--border-hair)',
            borderStyle: 'solid'
          });
          element.append(probe);
          const actual = getComputedStyle(element);
          const expected = getComputedStyle(probe);
          const result = [
            'backgroundColor',
            'borderTopColor',
            'boxShadow',
            'borderTopLeftRadius',
            'borderTopWidth'
          ].every(property => actual[property] === expected[property]);
          probe.remove();
          return result;
        },
        [background, border, shadow]
      );
      expect(matches).toBe(true);
    }
  });
}

test('forwards refs and attributes, keeps overrides and print pagination', async ({page}) => {
  await openComponent(page, 'Card');
  const card = page.locator('[data-test="custom"]');
  await expect(card).toHaveAttribute('id', 'custom-card');
  await expect(card).toHaveAttribute('aria-describedby', 'card-description');
  await expect(card).toHaveCSS('padding-top', '12px');
  expect(
    await card.evaluate(element => {
      const probe = document.createElement('span');
      probe.style.borderRadius = 'var(--radius-sm)';
      element.append(probe);
      const result =
        getComputedStyle(element).borderTopLeftRadius ===
        getComputedStyle(probe).borderTopLeftRadius;
      probe.remove();
      return result;
    })
  ).toBe(true);
  await page.getByRole('button', {name: 'Check card ref'}).click();
  await expect(card).toHaveAttribute('data-ref', 'ready');
  await page.emulateMedia({media: 'print'});
  await expect(card).toHaveCSS('break-inside', 'avoid');
});
