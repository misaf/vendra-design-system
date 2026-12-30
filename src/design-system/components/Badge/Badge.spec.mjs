import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('is plain text with its tone; uppercase in English only', async ({page}) => {
  await openComponent(page, 'Badge');
  const badge = page.getByText('Sold out');
  await expect(badge).toHaveClass(/ag-badge--danger/);
  await expect(badge).toHaveCSS('text-transform', 'uppercase');
  await expect(page.locator('[data-test=solid]')).toHaveClass(/ag-badge--solid/);
  await openComponent(page, 'Badge', 'fa');
  await expect(page.getByText('Sold out')).toHaveCSS('text-transform', 'none');
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'Badge');
});

const tones = {
  neutral: ['--surface-muted', '--text-secondary'],
  accent: ['--accent-soft', '--text-on-soft'],
  success: ['--success-soft', '--success'],
  warning: ['--warning-soft', '--warning'],
  info: ['--info-soft', '--text-info'],
  danger: ['--danger-soft', '--danger'],
  solid: ['--surface-strong', '--text-on-strong']
};

for (const lang of ['en', 'fa']) {
  test(`all seven tones use semantic colors and preserve typography (${lang})`, async ({page}) => {
    await openComponent(page, 'Badge', lang);
    for (const [tone, [background, color]] of Object.entries(tones)) {
      const badge = page.locator(`[data-test="${tone}"]`);
      await expect(badge).toHaveClass(new RegExp(`ag-badge--${tone}`));
      const colors = await badge.evaluate(
        (element, [background, color]) => {
          const probe = document.createElement('span');
          probe.style.backgroundColor = `var(${background})`;
          probe.style.color = `var(${color})`;
          element.append(probe);
          const actual = getComputedStyle(element);
          const expected = getComputedStyle(probe);
          const result = [
            actual.backgroundColor === expected.backgroundColor,
            actual.color === expected.color
          ];
          probe.remove();
          return result;
        },
        [background, color]
      );
      expect(colors).toEqual([true, true]);
      await expect(badge).toHaveCSS('text-transform', lang === 'fa' ? 'none' : 'uppercase');
    }
  });
}

test('forwards span refs and DOM attributes; consumer utilities and forced colors work', async ({
  page
}) => {
  await openComponent(page, 'Badge');
  const badge = page.locator('[data-test="custom"]');
  await expect(badge).toHaveAttribute('id', 'custom-badge');
  await expect(badge).toHaveAttribute('aria-describedby', 'badge-description');
  await expect(badge).toHaveCSS('margin-inline-start', '3px');
  expect(
    await badge.evaluate(element => {
      const probe = document.createElement('span');
      probe.style.paddingInlineStart = 'var(--space-4)';
      element.append(probe);
      const result =
        getComputedStyle(element).paddingInlineStart === getComputedStyle(probe).paddingInlineStart;
      probe.remove();
      return result;
    })
  ).toBe(true);
  await page.getByRole('button', {name: 'Check badge ref'}).click();
  await expect(badge).toHaveAttribute('data-ref', 'ready');
  await page.emulateMedia({forcedColors: 'active'});
  await expect(badge).toHaveCSS('outline-style', 'solid');
});
