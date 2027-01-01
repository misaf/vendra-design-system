import {test, expect} from '@playwright/test';
import {scanAxe, openComponent} from '../../../../e2e/component-test.mjs';

test('queued toasts appear in a named region and close', async ({page}) => {
  await openComponent(page, 'ToastRegion');
  await page.getByRole('button', {name: 'Add'}).click();
  const region = page.getByRole('region', {name: 'Notifications'});
  const toast = region.getByRole('alertdialog');
  await expect(toast).toContainText('Added to your bag');
  await toast.getByRole('button', {name: 'Dismiss'}).click();
  await expect(region.getByRole('alertdialog')).toHaveCount(0);
});

test('passes axe in English and Persian', async ({page}) => {
  for (const lang of ['en', 'fa']) {
    await openComponent(page, 'ToastRegion', lang);
    expect(await scanAxe(page), lang).toEqual([]);
    await page.getByRole('button', {name: 'Add'}).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await expect(
      page.getByRole('button', {name: lang === 'fa' ? 'بستن' : 'Dismiss'})
    ).toBeVisible();
    expect(await scanAxe(page), lang).toEqual([]);
  }
});

test('a toast with an action has no timeout and stays until dismissed', async ({page}) => {
  await openComponent(page, 'ToastRegion');
  await page.clock.install();
  await page.getByRole('button', {name: 'Remove'}).click();
  const toast = page.getByRole('region', {name: 'Notifications'}).getByRole('alertdialog');
  await expect(toast).toContainText('Removed from your bag');
  // Asked for 50 ms; an action keeps it.
  await page.mouse.move(0, 0);
  await page.clock.fastForward(11000);
  await expect(toast.getByRole('button', {name: 'Undo'})).toBeVisible();
  await toast.getByRole('button', {name: 'Dismiss'}).click();
  await expect(toast).toHaveCount(0);
});

test('a timed toast without an action stays at least ten seconds', async ({page}) => {
  await openComponent(page, 'ToastRegion');
  await page.clock.install();
  await page.getByRole('button', {name: 'Copy'}).click();
  const toast = page.getByRole('region', {name: 'Notifications'}).getByRole('alertdialog');
  await expect(toast).toContainText('Code copied');
  await page.mouse.move(0, 0);
  await page.clock.fastForward(9000);
  await expect(toast).toBeVisible();
  await page.clock.fastForward(1100);
  await expect(toast).toHaveCount(0);
});

test('F6 reaches the localized notification landmark and focus pauses the timer', async ({
  page
}) => {
  await openComponent(page, 'ToastRegion');
  await page.getByRole('button', {name: 'Use default label'}).click();
  await page.clock.install();
  await page.getByRole('button', {name: 'Copy'}).click();
  const region = page.getByRole('region', {name: '1 notification.'});
  await expect(region.getByRole('alertdialog')).toBeVisible();
  await page.keyboard.press('F6');
  await expect(region).toBeFocused();
  await page.clock.fastForward(11000);
  await expect(region.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button', {name: 'Copy'}).focus();
  await page.mouse.move(0, 0);
  await page.clock.fastForward(11000);
  await expect(region).toHaveCount(0);
});
