import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('hidden from screen readers, in the shapes asked for', async ({page}) => {
  await openComponent(page, 'Skeleton');
  for (const shape of ['lines', 'circle', 'card'])
    await expect(page.locator('.' + shape)).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.lines .ag-skel')).toHaveCount(3);
  await expect(page.locator('.circle')).toHaveCSS('height', '48px');
});

test('the shimmer stops with reduced motion', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await openComponent(page, 'Skeleton');
  const running = await page.evaluate(
    () => document.getAnimations().filter(animation => animation.playState === 'running').length
  );
  expect(running).toBe(0);
});

test('stays visible in forced colours, outlined instead of filled', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openComponent(page, 'Skeleton');
  const circle = page.locator('.circle');
  await expect(circle).toHaveCSS('border-top-style', 'solid');
  await expect(circle).toHaveCSS('border-top-width', '1px');
  const shimmer = await circle.evaluate(node => getComputedStyle(node, '::after').display);
  expect(shimmer).toBe('none');
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'Skeleton');
});

test('all five shapes retain default and dynamic geometry, refs and overrides', async ({page}) => {
  await openComponent(page, 'Skeleton');
  const text = page.locator('[data-test="text"]');
  await expect(text).toHaveAttribute('id', 'text-skeleton');
  await expect(text.locator('span').first()).toHaveCSS('height', '14px');
  const last = text.locator('span').last();
  expect(
    await last.evaluate(
      element =>
        Math.abs(
          element.getBoundingClientRect().width /
            element.parentElement.getBoundingClientRect().width -
            0.6
        ) < 0.01
    )
  ).toBe(true);
  await expect(page.locator('.card > span')).toHaveCount(4);
  await expect(page.locator('.card > .ag-skel--arch')).toHaveCSS('aspect-ratio', '4 / 5');
  await expect(page.locator('[data-test="block"]')).toHaveCSS('height', '120px');
  await expect(page.locator('[data-test="arch"]')).toHaveCSS('width', '80px');
  await expect(page.locator('[data-test="arch"]')).toHaveCSS('height', '100px');
  await expect(page.locator('[data-test="ellipse"]')).toHaveCSS('border-top-left-radius', '50%');
  await expect(page.locator('[data-test="ellipse"]')).toHaveCSS('height', '40px');
  await expect(page.locator('[data-test="custom"]')).toHaveCSS('height', '30px');
  await expect(page.locator('[data-test="custom"]')).toHaveCSS('border-top-left-radius', '9px');
  await expect(page.locator('[data-test="override"]')).toHaveCSS('width', '70px');
  await expect(page.locator('[data-test="single"] span')).toHaveCount(1);
  await expect(page.locator('[data-test="single"] span')).toHaveCSS('height', '12px');
  await expect(page.locator('[data-test="single"] span')).toHaveCSS(
    'border-top-left-radius',
    '3px'
  );
  await page.getByRole('button', {name: 'Check skeleton refs'}).click();
  for (const shape of ['lines', 'circle', 'card']) {
    await expect(page.locator('.' + shape)).toHaveAttribute('data-ref', 'ready');
    await expect(page.locator('.' + shape)).toHaveAttribute('aria-hidden', 'true');
  }
});

test('the shimmer follows English and Persian direction', async ({page}) => {
  for (const [lang, direction] of [
    ['en', 'normal'],
    ['fa', 'reverse']
  ]) {
    await openComponent(page, 'Skeleton', lang);
    expect(
      await page
        .locator('.circle')
        .evaluate(element => getComputedStyle(element, '::after').animationDirection)
    ).toBe(direction);
  }
});
