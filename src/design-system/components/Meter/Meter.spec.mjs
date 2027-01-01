import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('a named meter with its value, range and readable value', async ({page}) => {
  await openComponent(page, 'Meter');
  const meter = page.getByRole('meter', {name: 'Free delivery'});
  await expect(meter).toHaveAttribute('aria-valuenow', '3800000');
  await expect(meter).toHaveAttribute('aria-valuemin', '0');
  await expect(meter).toHaveAttribute('aria-valuemax', '5000000');
  await expect(meter).toHaveAttribute('aria-valuetext', '3.8M of 5M');
});

for (const [lang, percent] of [
  ['en', '75%'],
  ['fa', '۷۵٪']
])
  test(`without valueLabel it reads a percentage in the page language (${lang})`, async ({
    page
  }) => {
    await openComponent(page, 'Meter', lang);
    await expect(page.getByRole('meter', {name: 'Profile'})).toHaveAttribute(
      'aria-valuetext',
      percent
    );
  });

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'Meter');
});

test('clamps the accessible range and preserves hidden value text', async ({page}) => {
  await openComponent(page, 'Meter');
  const below = page.getByRole('meter', {name: 'Below minimum'});
  await expect(below).toHaveAttribute('aria-valuenow', '10');
  await expect(below).toHaveAttribute('aria-valuetext', '0%');
  await expect(below.locator('.ag-meter__head')).toHaveCount(0);
  const above = page.getByRole('meter', {name: 'Above maximum'});
  await expect(above).toHaveAttribute('aria-valuenow', '20');
  await expect(above).toHaveAttribute('aria-valuetext', '100%');
  const equal = page.getByRole('meter', {name: 'External target'});
  await expect(equal).toHaveAttribute('aria-valuenow', '10');
  await expect(equal).toHaveAttribute('aria-valuetext', '0%');
});

for (const lang of ['en', 'fa']) {
  test(`fills from inline start for a partial range (${lang})`, async ({page}) => {
    await openComponent(page, 'Meter', lang);
    const meter = page.locator('.partial');
    await expect(meter).toHaveAttribute('data-range', 'custom');
    const track = await meter.locator('.ag-meter__track').boundingBox();
    const fill = await meter.locator('.ag-meter__fill').boundingBox();
    expect(fill.width).toBeCloseTo(track.width / 2, 0);
    expect(lang === 'fa' ? fill.x + fill.width : fill.x).toBeCloseTo(
      lang === 'fa' ? track.x + track.width : track.x,
      0
    );
    await expect(page.getByRole('meter', {name: 'Reached'})).toHaveClass(/ag-meter--done/);
  });
}
