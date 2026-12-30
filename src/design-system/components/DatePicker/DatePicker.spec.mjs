import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

// React Aria's DatePicker and calendar, in Shamsi and Gregorian.
for (const lang of ['en', 'fa'])
  test(`picks a day from the grid in the default calendar, before-min days are off (${lang})`, async ({
    page
  }) => {
    await openComponent(page, 'DatePicker', lang);
    const open = lang === 'fa' ? 'انتخاب از تقویم' : 'Choose a date';
    await page.getByRole('button', {name: open}).click();
    const grid = page.getByRole('grid');
    await expect(grid).toBeVisible();
    // 8 October 2026 is 16 Mehr 1405: the grid shows Mehr in Persian, October in English.
    await expect(page.locator('.ag-cal__title')).toHaveText(
      lang === 'fa' ? /۱۴۰۵ مهر/ : /October 2026/
    );
    await expect(grid.locator('[data-selected]')).toHaveText(lang === 'fa' ? '۱۶' : '8');
    // 4 October (12 Mehr) is before minDate.
    const beforeMin = new RegExp('^' + (lang === 'fa' ? '۱۲' : '4') + '$');
    await expect(
      grid.locator('.ag-cal__cell[data-disabled]').filter({hasText: beforeMin})
    ).toHaveCount(1);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(grid).toBeHidden();
    await expect(page.locator('output[data-test=date]')).toHaveText('2026-10-15');
  });

test('switches calendar and keeps the date', async ({page}) => {
  await openComponent(page, 'DatePicker', 'fa');
  const calendars = page.getByRole('radiogroup', {name: 'تقویم'});
  await expect(calendars.getByRole('radio', {name: 'شمسی'})).toBeChecked();
  await calendars.getByRole('radio', {name: 'میلادی'}).click();
  await expect(calendars.getByRole('radio', {name: 'میلادی'})).toBeChecked();
  await expect(page.locator('output[data-test=date]')).toHaveText('2026-10-08');
  await expect(page.getByRole('spinbutton', {name: /ماه/})).toHaveText('۱۰');
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'DatePicker');
});

for (const lang of ['en', 'fa']) {
  test(`${lang}: controlled date, fieldset ref, single calendar and upper bound`, async ({
    page
  }) => {
    await page.clock.setFixedTime(new Date('2026-10-01T10:00:00+03:30'));
    await openComponent(page, 'DatePicker', lang);
    const field = page.locator('fieldset.ag-date').filter({has: page.locator('#when')});
    const dateInput = page.locator('#when');
    await expect(field).toHaveCSS('gap', '16px');
    await expect(field).toHaveCSS('max-width', '480px');
    await page.getByRole('button', {name: 'Focus date', exact: true}).click();
    await expect(dateInput.getByRole('spinbutton').first()).toBeFocused();
    await page.getByRole('button', {name: 'Update date', exact: true}).click();
    await expect(page.locator('[data-test="date"]')).toHaveText('2026-10-12');
    await page.getByRole('button', {name: 'Use Gregorian only', exact: true}).click();
    await expect(field.getByRole('radiogroup')).toHaveCount(0);
    await expect(field.locator('.ag-date__eq')).toHaveCount(0);
    const open = field.getByRole('button', {
      name: lang === 'fa' ? 'انتخاب از تقویم' : 'Choose a date'
    });
    await open.click();
    await expect(page.getByRole('grid').locator('[data-selected]')).toHaveText(
      lang === 'fa' ? '۱۲' : '12'
    );
    await page.emulateMedia({forcedColors: 'active'});
    await expect(page.getByRole('grid').locator('[data-selected]')).toHaveCSS(
      'forced-color-adjust',
      'none'
    );
    await page.keyboard.press('Escape');
    await expect(page.getByRole('grid')).toBeHidden();
    await expect(open).toBeFocused();
    await page.getByRole('button', {name: 'Last allowed date', exact: true}).click();
    await open.click();
    await expect(
      page.getByRole('button', {name: lang === 'fa' ? 'ماه بعد' : 'Next month', exact: true})
    ).toBeDisabled();
    await expect(page.getByRole('grid').locator('[data-selected]')).toHaveText(
      lang === 'fa' ? '۳۱' : '31'
    );
  });

  test(`${lang}: yearly date clamping, external validation and density`, async ({page}) => {
    await page.clock.setFixedTime(new Date('2026-03-01T10:00:00+03:30'));
    await openComponent(page, 'DatePicker', lang);
    const root = page.locator('#recurring');
    const month = root.locator('#recurring-m');
    const day = root.locator('#recurring-d');
    await expect(day).toHaveClass(/ag-input--error/);
    await expect(day).toHaveAccessibleDescription(/Choose the recurring day.*Annual reminder/);
    await month.click();
    const popup = page.locator('.ag-select__popover');
    await expect(popup).toHaveAttribute('data-density', 'tv');
    await page
      .getByRole('option', {name: lang === 'fa' ? 'فوریه' : 'February', exact: true})
      .click();
    await expect(page.locator('[data-test="recurring"]')).toHaveText(
      JSON.stringify({cal: 'g', m: 2, d: 29})
    );
    await day.click();
    await expect(
      page.getByRole('option', {name: lang === 'fa' ? '۳۰' : '30', exact: true})
    ).toHaveCount(0);
    await page.keyboard.press('Escape');
    await root.getByRole('radio', {name: lang === 'fa' ? 'شمسی' : 'Shamsi', exact: true}).click();
    await expect(page.locator('[data-test="recurring"]')).toHaveText(
      JSON.stringify({cal: 'j', m: 12, d: 9})
    );
  });
}
