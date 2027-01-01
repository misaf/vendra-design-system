import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('decorative unless labelled; size and colour apply', async ({page}) => {
  await openComponent(page, 'Icon');
  await expect(page.locator('[data-test=decorative]')).toHaveAttribute('aria-hidden', 'true');
  const saved = page.getByRole('img', {name: 'Saved'});
  await expect(saved).toHaveCSS('width', '28px');
  await expect(saved).toHaveCSS('background-color', 'rgb(200, 64, 95)');
});

test('arrows mirror in right-to-left pages unless flipRtl is false', async ({page}) => {
  await openComponent(page, 'Icon', 'fa');
  await expect(page.locator('[data-test=arrow]')).not.toHaveCSS('transform', 'none');
  await expect(page.locator('[data-test=fixed]')).toHaveCSS('transform', 'none');
  await openComponent(page, 'Icon', 'en');
  await expect(page.locator('[data-test=arrow]')).toHaveCSS('transform', 'none');
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'Icon');
});

test('scales numeric sizes and preserves explicit lengths and style overrides', async ({page}) => {
  await openComponent(page, 'Icon');
  const scaled = page.locator('[data-test=scaled]');
  await expect(scaled).toHaveCSS('width', '30px');
  await expect(scaled).toHaveCSS('display', 'inline-block');
  await expect(scaled).toHaveCSS('flex', '0 0 auto');
  await expect(page.locator('[data-test=css-size]')).toHaveCSS('width', '12px');
  const override = page.locator('[data-test=override]');
  await expect(override).toHaveCSS('width', '16px');
  await expect(override).toHaveCSS('display', 'block');
  await expect(override).toHaveCSS('flex', '1 1 auto');
});

test('unknown names including inherited object keys render empty and warn once', async ({page}) => {
  const warnings = [];
  page.on('console', message => {
    if (message.type() === 'warning' && message.text().includes('Icon: "toString"'))
      warnings.push(message.text());
  });
  await openComponent(page, 'Icon');
  for (const id of ['unknown', 'unknown-again']) {
    const icon = page.locator(`[data-test=${id}]`);
    await expect(icon).toHaveCSS('mask-image', 'none');
    await expect(icon).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }
  expect(warnings).toHaveLength(1);
});

test('labelled masks stay visible in forced colors', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await openComponent(page, 'Icon');
  const icon = page.getByRole('img', {name: 'Saved'});
  await expect(icon).not.toHaveCSS('mask-image', 'none');
  await expect(icon).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(icon).toHaveCSS('forced-color-adjust', 'none');
});
