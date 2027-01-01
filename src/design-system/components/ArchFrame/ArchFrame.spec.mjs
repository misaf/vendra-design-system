import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('an image with its alt, or a placeholder named by alt', async ({page}) => {
  await openComponent(page, 'ArchFrame');
  await expect(page.getByRole('img', {name: 'Lavender Whisper'})).toHaveAttribute(
    'loading',
    'lazy'
  );
  await expect(page.getByRole('img', {name: 'Bouquet photo'})).toHaveText('photo');
});

test('the ratio sets the shape; a circle is always square', async ({page}) => {
  await openComponent(page, 'ArchFrame');
  const photo = await page.locator('.photo').boundingBox();
  expect(Math.round((photo.width / photo.height) * 100)).toBe(80);
  const circle = await page.locator('.circle').boundingBox();
  expect(Math.round(circle.width)).toBe(Math.round(circle.height));
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'ArchFrame');
});

test('preserves fill, soft, ring and thumbnail variants and consumer overrides', async ({page}) => {
  await openComponent(page, 'ArchFrame');
  await expect(page.locator('.soft')).toHaveClass(/ag-arch--soft.*ag-arch--ring.*ag-arch--product/);
  await expect(page.locator('.soft')).toHaveCSS('border-top-width', '6px');
  await expect(page.locator('.fill')).toHaveCSS('height', '180px');
  await expect(page.locator('.fill')).toHaveCSS('min-height', '120px');
  await expect(page.locator('.thumb')).toHaveCSS('width', '48px');
  await expect(page.getByRole('img', {name: 'Thumbnail'})).toBeEmpty();
  await expect(page.locator('.no-placeholder .ag-arch__ph')).toHaveCount(0);
  await expect(page.locator('.no-placeholder')).toHaveCSS('aspect-ratio', '2 / 1');
});

test('keeps image cropping and disables hover zoom with reduced motion', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await openComponent(page, 'ArchFrame');
  const frame = page.locator('.zoom');
  const image = frame.locator('img');
  await expect(image).toHaveCSS('object-position', '50% 30%');
  await frame.hover();
  await expect(image).toHaveCSS('transform', 'matrix(1.04, 0, 0, 1.04, 0, 0)');
  await page.emulateMedia({reducedMotion: 'reduce'});
  await expect(image).toHaveCSS('transform', 'none');
});
