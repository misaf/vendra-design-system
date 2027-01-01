import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('an ordered list; the current step is marked; done steps are buttons', async ({page}) => {
  await openComponent(page, 'Stepper');
  const steps = page.getByRole('list', {name: 'Checkout', exact: true});
  await expect(steps.getByRole('listitem')).toHaveCount(3);
  await expect(steps.locator('[aria-current=step]')).toContainText('Payment');
  await steps.getByRole('button', {name: 'Bag done'}).click();
  await expect(page.locator('output[data-test=current]')).toHaveText('0');
  await expect(steps.getByRole('button')).toHaveCount(0);
});

test('compact shows a caption and keeps the labels for screen readers', async ({page}) => {
  await openComponent(page, 'Stepper');
  await expect(
    page.getByRole('list', {name: 'Checkout, compact'}).locator('..').locator('.ag-steps__caption')
  ).toHaveText('Step 2 of 3 · Delivery');
  const compact = page.getByRole('list', {name: 'Checkout, compact'});
  await expect(compact.locator('[aria-current=step]')).toContainText('Delivery');
});

test('numbers follow formatNumber', async ({page}) => {
  await openComponent(page, 'Stepper', 'fa');
  await expect(page.locator('.ag-steps__item--current .ag-steps__dot').first()).toHaveText('۳');
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'Stepper');
});

test('compact completed steps work by keyboard and update the caption', async ({page}) => {
  await openComponent(page, 'Stepper');
  const compact = page.getByRole('list', {name: 'Checkout, compact'});
  const button = compact.getByRole('button', {name: 'Bag done'});
  await expect(compact.getByRole('button')).toHaveCount(1);
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(compact.locator('[aria-current=step]')).toContainText('Bag');
  await expect(compact.getByRole('button')).toHaveCount(0);
  await expect(compact.locator('..').locator('.ag-steps__caption')).toHaveText('Step 1 of 3 · Bag');
});

test('compact supports pre-localized numbers and React captions', async ({page}) => {
  await openComponent(page, 'Stepper', 'fa');
  const localized = page.getByRole('list', {name: 'Localized checkout'});
  await expect(localized.locator('[aria-current=step] .ag-steps__dot')).toHaveText('۲');
  await expect(localized.locator('..').locator('.ag-steps__caption strong')).toHaveText(
    '۲/۲ · Delivery'
  );
  await expect(localized.getByRole('button')).toHaveCount(0);
});
