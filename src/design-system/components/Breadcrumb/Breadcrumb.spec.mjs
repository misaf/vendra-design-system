import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('a named navigation of links; the last item is the current page', async ({page}) => {
  await openComponent(page, 'Breadcrumb');
  const trail = page.getByRole('navigation', {name: 'Breadcrumb'});
  await expect(trail.getByRole('link', {name: 'Shop'})).toHaveAttribute('href', '#shop');
  const current = trail.getByText('Ivory Morning box');
  await expect(current).toHaveAttribute('aria-current', 'page');
  await expect(current).toHaveAttribute('aria-disabled', 'true');
  await expect(trail.locator('a')).toHaveCount(2);
  await current.click({force: true});
  await expect(page).not.toHaveURL(/#current$/);
  await expect(page.locator('output[data-test=opened]')).toHaveText('');
  await trail.getByRole('link', {name: 'Flower boxes'}).click();
  await expect(page.locator('output[data-test=opened]')).toHaveText('boxes');
  await expect(page).not.toHaveURL(/#boxes$/);
});

test('named in the page language, separators mirrored', async ({page}) => {
  await openComponent(page, 'Breadcrumb', 'fa');
  const trail = page.getByRole('navigation', {name: 'مسیر صفحه'});
  await expect(trail).toBeVisible();
  await expect(trail.locator('.ag-flip-rtl').first()).not.toHaveCSS('transform', 'none');
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'Breadcrumb');
});

test('keyboard activation supports cancellable navigation and native links', async ({page}) => {
  await openComponent(page, 'Breadcrumb');
  const trail = page.getByRole('navigation', {name: 'Breadcrumb'});
  const boxes = trail.getByRole('link', {name: 'Flower boxes'});
  await boxes.focus();
  await boxes.press('Enter');
  await expect(page.locator('output[data-test=opened]')).toHaveText('boxes');
  await expect(page).not.toHaveURL(/#boxes$/);
  await trail.getByRole('link', {name: 'Shop'}).press('Enter');
  await expect(page).toHaveURL(/#shop$/);
});

test('keyboard and pointer activate in-place items without a URL', async ({page}) => {
  await openComponent(page, 'Breadcrumb');
  const trail = page.getByRole('navigation', {name: 'In-place breadcrumb'});
  const action = trail.getByRole('link', {name: 'Previous'});
  const output = page.locator('output[data-test=action-count]');
  await action.focus();
  await action.press('Enter');
  await expect(output).toHaveText('1');
  await action.click();
  await expect(output).toHaveText('2');
});
