import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('a toggle button whose pressed state follows selected', async ({page}) => {
  await openComponent(page, 'Chip');
  await expect(page.getByRole('button', {name: 'Dried'})).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', {name: 'Wild'})).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', {name: 'Wild'}).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', {name: 'Wild'})).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', {name: 'Dried'})).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('button', {name: 'Seasonal'})).toBeDisabled();
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'Chip');
});

test('preserves public overrides, refs and selection versus action semantics', async ({page}) => {
  await openComponent(page, 'Chip');
  const custom = page.getByRole('button', {name: 'Custom', exact: true});
  const action = page.getByRole('button', {name: 'Remove example'});
  const clicks = page.locator('[data-test="clicks"]');
  await expect(custom).toHaveAttribute('id', 'custom-chip');
  await expect(custom).toHaveAttribute('data-test', 'custom-chip');
  await expect(custom).toHaveClass(/tw:px-2/);
  await expect(custom).toHaveCSS('margin-inline-start', '3px');
  expect(await custom.evaluate(el => getComputedStyle(el).paddingInlineStart)).toBe(
    await custom.evaluate(el => {
      const probe = document.createElement('span');
      probe.style.paddingInlineStart = 'var(--space-2)';
      el.append(probe);
      const padding = getComputedStyle(probe).paddingInlineStart;
      probe.remove();
      return padding;
    })
  );
  await page.getByRole('button', {name: 'Focus custom'}).click();
  await expect(custom).toBeFocused();
  await page.keyboard.press('Space');
  await expect(clicks).toHaveText('1');
  await expect(custom).toHaveAttribute('aria-pressed', 'false');
  await custom.click();
  await expect(clicks).toHaveText('2');
  await expect(action).toHaveClass(/ag-chip--selected/);
  await expect(action).not.toHaveAttribute('aria-pressed');
  await action.focus();
  await page.keyboard.press('Enter');
  await expect(clicks).toHaveText('3');
  await page.getByRole('button', {name: 'Seasonal'}).click({force: true});
  await expect(clicks).toHaveText('3');
});
