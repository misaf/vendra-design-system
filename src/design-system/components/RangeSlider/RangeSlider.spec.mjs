import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

for (const lang of ['en', 'fa'])
  test(`thumbs move by step, stay a step apart and read formatValue (${lang})`, async ({page}) => {
    await openComponent(page, 'RangeSlider', lang);
    const low = page.getByRole('slider', {name: 'Min price'});
    const result = page.locator('[data-test=range]');
    await expect(low).toHaveAttribute('aria-valuetext', '20 Toman');
    await low.focus();
    await page.keyboard.press(lang === 'fa' ? 'ArrowLeft' : 'ArrowRight');
    await expect(result).toHaveText('30-80');
    await expect(low).toHaveAttribute('aria-valuetext', '30 Toman');
    await page.keyboard.press('End');
    await expect(result).toHaveText('70-80');
  });

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'RangeSlider');
});

for (const lang of ['en', 'fa'])
  test(
    'external labels name range and single thumbs without descendant text (' + lang + ')',
    async ({page}) => {
      await openComponent(page, 'RangeSlider', lang);
      const low = page.getByRole('slider', {name: 'Low Delivery price', exact: true});
      const high = page.getByRole('slider', {name: 'High Delivery price', exact: true});
      await expect(low).toHaveAttribute('aria-valuetext', '20');
      await expect(high).toHaveAttribute('aria-valuetext', '80');
      await expect(page.getByRole('slider', {name: 'Quantity', exact: true})).toHaveAttribute(
        'aria-valuetext',
        '3'
      );
      await page.getByRole('checkbox', {name: 'Rename external label'}).check();
      await expect(page.getByRole('slider', {name: 'Low Updated price', exact: true})).toHaveCount(
        1
      );
      await expect(page.getByRole('slider', {name: 'High Updated price', exact: true})).toHaveCount(
        1
      );
    }
  );

for (const lang of ['en', 'fa']) {
  test(`single values, external updates and root ref (${lang})`, async ({page}) => {
    await openComponent(page, 'RangeSlider', lang);
    const single = page.getByRole('slider', {name: 'Controlled quantity', exact: true});
    const uncontrolled = page.getByRole('slider', {name: 'Quantity', exact: true});
    const root = page.locator('[data-test=single]');
    await expect(root).toHaveClass(/consumer-range/);
    await expect(root.locator('.ag-range__vals')).toHaveCount(0);
    await page.getByRole('button', {name: 'Focus single'}).click();
    await expect(single).toBeFocused();
    await single.press('End');
    await expect(single).toHaveAttribute('aria-valuetext', '5');
    await expect(page.locator('[data-test=single-value]')).toHaveText('5');
    await uncontrolled.press('ArrowUp');
    await expect(uncontrolled).toHaveAttribute('aria-valuetext', '4');
    await page.getByRole('button', {name: 'Reset single'}).click();
    await expect(single).toHaveAttribute('aria-valuetext', '3');
    await expect(uncontrolled).toHaveAttribute('aria-valuetext', '4');
    await single.press('Home');
    await expect(single).toHaveAttribute('aria-valuetext', '1');
  });

  test(`pressing the rail and dragging the nearest thumb preserve RTL and step bounds (${lang})`, async ({
    page
  }) => {
    await openComponent(page, 'RangeSlider', lang);
    const rail = page.locator('.ag-range__rail').first();
    const low = page.getByRole('slider', {name: 'Min price'});
    const high = page.getByRole('slider', {name: 'Max price'});
    const result = page.locator('[data-test=range]');
    const box = await rail.boundingBox();
    const point = fraction => box.x + box.width * (lang === 'fa' ? 1 - fraction : fraction);
    const y = box.y + box.height / 2;
    await page.mouse.click(point(0.4), y);
    await expect(result).toHaveText('40-80');
    await expect(low).toHaveAttribute('aria-valuetext', '40 Toman');
    await page.mouse.move(point(0.8), y);
    await page.mouse.down();
    await page.mouse.move(point(0.6), y, {steps: 5});
    await page.mouse.up();
    await expect(result).toHaveText('40-60');
    await high.press('Home');
    await expect(result).toHaveText('40-50');
    await expect(high).toHaveAttribute('aria-valuetext', '50 Toman');
  });
}
