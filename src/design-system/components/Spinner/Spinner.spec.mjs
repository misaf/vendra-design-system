import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

for (const [lang, loading] of [
  ['en', 'Loading'],
  ['fa', 'در حال بارگذاری']
])
  test(`a polite status named in the page language (${lang})`, async ({page}) => {
    await openComponent(page, 'Spinner', lang);
    await expect(page.getByRole('status').first()).toHaveText(loading);
    await expect(page.getByRole('status').nth(1)).toHaveText('Loading delivery times');
  });

test('decorative leaves no status and hides the ring', async ({page}) => {
  await openComponent(page, 'Spinner');
  await expect(page.getByRole('status')).toHaveCount(2);
  await expect(page.locator('.decorative')).toHaveAttribute('aria-hidden', 'true');
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'Spinner');
});

for (const lang of ['en', 'fa']) {
  test(`ring geometry and logical open edge follow ${lang}`, async ({page}) => {
    await openComponent(page, 'Spinner', lang);
    const ring = page.getByRole('status').first().locator('.ag-spin');
    await expect(ring).toHaveCSS('width', '20px');
    await expect(ring).toHaveCSS('height', '20px');
    await expect(ring).toHaveCSS('border-top-width', '2px');
    await expect(ring).toHaveCSS('border-top-left-radius', '50%');
    await expect(ring).toHaveCSS('border-inline-end-color', 'rgba(0, 0, 0, 0)');
    expect(
      await ring.evaluate(
        element =>
          getComputedStyle(element).borderInlineStartColor === getComputedStyle(element).color
      )
    ).toBe(true);
    await expect(page.getByRole('status').nth(1).locator('.ag-spin')).toHaveCSS('width', '28px');
  });
}

test('refs, DOM attributes and overrides reach the appropriate outer element', async ({page}) => {
  await openComponent(page, 'Spinner');
  const status = page.locator('[data-test="status-spinner"]');
  const decorative = page.locator('.decorative');
  await expect(status).toHaveAttribute('id', 'status-spinner');
  await expect(status).toHaveCSS('vertical-align', 'top');
  await expect(status).toHaveCSS('margin-inline-start', '3px');
  await expect(decorative).toHaveAttribute('id', 'decorative-spinner');
  await expect(decorative).toHaveAttribute('aria-hidden', 'true');
  await expect(decorative).toHaveCSS('width', '24px');
  await expect(decorative).toHaveCSS('height', '22px');
  await expect(decorative).toHaveCSS('border-top-width', '3px');
  await page.getByRole('button', {name: 'Check spinner refs'}).click();
  await expect(status).toHaveAttribute('data-ref', 'ready');
  await expect(decorative).toHaveAttribute('data-ref', 'ready');
});

test('reduced motion slows the ring and forced colors retain the open edge', async ({page}) => {
  await openComponent(page, 'Spinner');
  const ring = page.getByRole('status').first().locator('.ag-spin');
  await expect(ring).toHaveCSS('animation-duration', '0.7s');
  await page.emulateMedia({reducedMotion: 'reduce', forcedColors: 'active'});
  await expect(ring).toHaveCSS('animation-duration', '2.4s');
  for (const [locator, systemColor] of [
    [ring, 'CanvasText'],
    [page.locator('[data-test="button-spinner"]'), 'ButtonText']
  ]) {
    await expect(locator).toHaveCSS('forced-color-adjust', 'none');
    await expect(locator).toHaveCSS('border-inline-end-color', 'rgba(0, 0, 0, 0)');
    expect(
      await locator.evaluate((element, color) => {
        const probe = document.createElement('span');
        probe.style.color = color;
        probe.style.forcedColorAdjust = 'none';
        element.append(probe);
        const result = getComputedStyle(element).borderTopColor === getComputedStyle(probe).color;
        probe.remove();
        return result;
      }, systemColor)
    ).toBe(true);
  }
});
