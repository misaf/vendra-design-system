import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('hidden until focused, then moves focus to the target without changing the URL', async ({
  page
}) => {
  await openComponent(page, 'SkipLink');
  const skip = page.getByRole('link', {name: 'Skip to content'});
  const hidden = await skip.boundingBox();
  expect(hidden === null || hidden.y + hidden.height <= 0 || hidden.width <= 1).toBe(true);
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  const url = page.url();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  await expect(page.locator('#main')).toHaveAttribute('tabindex', '-1');
  expect(page.url()).toBe(url);
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'SkipLink');
});

test('preserves custom destinations, refs, overrides and caller cancellation', async ({page}) => {
  await openComponent(page, 'SkipLink');
  const custom = page.getByRole('link', {name: 'Skip to details'});
  await expect(custom).toHaveAttribute('data-ref-tag', 'A');
  await expect(custom).toHaveAttribute('data-test', 'custom-skip');
  await expect(custom).toHaveClass(/custom-skip/);
  await expect(custom).toHaveCSS('margin-top', '16px');
  const url = page.url();
  await custom.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#details')).toBeFocused();
  await expect(page.locator('#details')).toHaveAttribute('tabindex', '0');
  await expect(page).toHaveURL(url);
  const cancelled = page.getByRole('link', {name: 'Cancel skip'});
  await cancelled.focus();
  await page.keyboard.press('Enter');
  await expect(cancelled).toBeFocused();
  await expect(page).toHaveURL(url);
});

test('uses logical placement, inverse colors, focus ring, and hides in print', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  for (const lang of ['en', 'fa']) {
    await openComponent(page, 'SkipLink', lang);
    const skip = page.getByRole('link', {
      name: lang === 'fa' ? 'رفتن به محتوا' : 'Skip to content'
    });
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await expect(skip).toHaveCSS('position', 'fixed');
    await expect(skip).toHaveCSS('text-decoration-line', 'none');
    await expect(skip).toHaveCSS('outline-style', 'solid');
    await expect(skip).toHaveCSS('transition-property', 'none');
    const geometry = await skip.evaluate(element => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const sample = document.createElement('span');
      sample.style.color = 'var(--text-on-inverse)';
      sample.style.backgroundColor = 'var(--surface-inverse)';
      element.append(sample);
      const expected = getComputedStyle(sample);
      const result = {
        start: style.direction === 'rtl' ? innerWidth - rect.right : rect.left,
        top: rect.top,
        correctColor: style.color === expected.color,
        correctBackground: style.backgroundColor === expected.backgroundColor
      };
      sample.remove();
      return result;
    });
    expect(geometry).toEqual({start: 12, top: 12, correctColor: true, correctBackground: true});
    await page.emulateMedia({media: 'print'});
    await expect(skip).toBeHidden();
    await page.emulateMedia({media: 'screen'});
  }
});
