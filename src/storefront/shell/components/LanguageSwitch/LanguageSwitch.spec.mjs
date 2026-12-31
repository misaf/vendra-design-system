import {test, expect} from '@playwright/test';
import {
  expectStorefrontAccessible,
  openStorefrontComponent
} from '../../../../../e2e/component-test.mjs';

test('one pressed toggle per language, each in its own language', async ({page}) => {
  await openStorefrontComponent(page, 'LanguageSwitch');
  const group = page.getByRole('group', {name: 'Language', exact: true});
  const persian = group.getByRole('button', {name: 'فا'});
  await expect(group.getByRole('button', {name: 'EN'})).toHaveAttribute('aria-pressed', 'true');
  await expect(persian).toHaveAttribute('lang', 'fa');
  await persian.click();
  await expect(page.locator('output[data-test=language]')).toHaveText('fa');
  await expect(persian).toHaveAttribute('aria-pressed', 'true');
});

test('the group is named in the page language', async ({page}) => {
  await openStorefrontComponent(page, 'LanguageSwitch', 'fa');
  await expect(page.getByRole('group', {name: 'زبان', exact: true})).toBeVisible();
});

test('passes axe in English and Persian', async ({page}) => {
  await expectStorefrontAccessible(page, 'LanguageSwitch');
});

test('configured options, provider wording and controlled selection are preserved', async ({
  page
}) => {
  await openStorefrontComponent(page, 'LanguageSwitch');
  const configured = page.getByRole('group', {name: 'Configured language'});
  await expect(configured.getByRole('button')).toHaveCount(1);
  await expect(configured.getByRole('button', {name: 'فا'})).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  const preferred = page.getByRole('group', {name: 'Preferred language'});
  const persian = preferred.getByRole('button', {name: 'فارسی'});
  await persian.focus();
  await page.keyboard.press('Space');
  await expect(persian).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('output[data-test=language]')).toHaveText('fa');
  await page.keyboard.press('Space');
  await expect(persian).toHaveAttribute('aria-pressed', 'true');
});

test('retains forced-colour selection and TV target dimensions', async ({page}) => {
  await openStorefrontComponent(page, 'LanguageSwitch');
  const tv = page.getByRole('group', {name: 'Configured language'}).getByRole('button');
  const sizes = await tv.evaluate(button => {
    const sample = document.createElement('span');
    sample.style.width = 'var(--control-h-xs)';
    sample.style.display = 'block';
    button.append(sample);
    const expected = getComputedStyle(sample).width;
    sample.remove();
    return [getComputedStyle(button).height, getComputedStyle(button).minWidth, expected];
  });
  expect(sizes.slice(0, 2)).toEqual([sizes[2], sizes[2]]);
  await page.emulateMedia({forcedColors: 'active'});
  const group = page.getByRole('group', {name: 'Language', exact: true});
  const selected = group.getByRole('button', {name: 'EN'});
  await expect(selected).toHaveCSS('forced-color-adjust', 'none');
  const colors = await selected.evaluate(button => {
    const sample = document.createElement('span');
    sample.style.cssText = 'forced-color-adjust:none;background:Highlight;color:HighlightText';
    button.append(sample);
    const result = [
      getComputedStyle(button).backgroundColor,
      getComputedStyle(button).color,
      getComputedStyle(sample).backgroundColor,
      getComputedStyle(sample).color
    ];
    sample.remove();
    return result;
  });
  expect(colors.slice(0, 2)).toEqual(colors.slice(2));
});
