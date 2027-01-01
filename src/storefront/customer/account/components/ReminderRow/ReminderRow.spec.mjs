import {test, expect} from '@playwright/test';
import {
  expectStorefrontAccessible,
  openStorefrontComponent
} from '../../../../../../e2e/component-test.mjs';

test('controls are named after the person; pausing hides "Send flowers"', async ({page}) => {
  await openStorefrontComponent(page, 'ReminderRow');
  await expect(page.getByRole('link', {name: 'Send flowers'})).toHaveAttribute('href', '#shop');
  const toggle = page.getByRole('switch', {name: 'Reminder for Sara'});
  await expect(toggle).toBeChecked();
  await page.getByRole('button', {name: 'Edit reminder for Sara'}).click();
  await expect(page.locator('output[data-test=action]')).toHaveText('edit');
  // The visible track is the target; the switch input itself sits under it.
  await page.locator('.ag-rem__controls .ag-switch').click();
  await expect(toggle).not.toBeChecked();
  await expect(page.getByText('Paused')).toBeVisible();
  await expect(page.getByRole('link', {name: 'Send flowers'})).toHaveCount(0);
});

test('the date tile is decorative (the date is also in the text)', async ({page}) => {
  await openStorefrontComponent(page, 'ReminderRow');
  await expect(page.locator('.ag-rem__tile')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.ag-rem__meta')).toContainText('12 Oct');
});

test('wording follows the page language', async ({page}) => {
  await openStorefrontComponent(page, 'ReminderRow', 'fa');
  await expect(page.getByRole('switch', {name: 'یادآور برای Sara'})).toBeVisible();
});

test('passes axe in English and Persian', async ({page}) => {
  await expectStorefrontAccessible(page, 'ReminderRow');
});

test('controls occupy their own row in a narrow Persian container', async ({page}) => {
  await openStorefrontComponent(page, 'ReminderRow', 'fa');
  await page.locator('.ag-remwrap').evaluate(element => {
    element.style.width = '320px';
  });
  await expect(page.locator('.ag-rem__controls')).toHaveCSS('flex-basis', '100%');
  const controls = page.locator('.ag-rem__controls');
  // In RTL the last control sits at the logical end (the left edge).
  await expect
    .poll(() =>
      controls.evaluate(element => {
        const last = element.lastElementChild;
        return Math.abs(last.getBoundingClientRect().left - element.getBoundingClientRect().left);
      })
    )
    .toBeLessThan(1);
  await expect(page.getByRole('switch', {name: 'یادآور برای Sara'})).toBeVisible();
});
