import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

for (const lang of ['en', 'fa']) {
  test(`shows progress and preserves paging link and live status (${lang})`, async ({page}) => {
    await openComponent(page, 'LoadMore', lang);
    const root = page.locator('#paging');
    const status = root.getByRole('status');
    const bar = root.locator('.ag-loadmore__bar');
    const fill = bar.locator('.ag-loadmore__fill');
    const next = root.getByRole('link');
    await expect(root).toHaveAttribute('data-ref-tag', 'DIV');
    await expect(root).toHaveAttribute('data-test', 'paging');
    await expect(root).toHaveClass(/custom-paging/);
    await expect(root).toHaveCSS('margin-block-start', '12px');
    await expect(root).toHaveCSS('direction', lang === 'fa' ? 'rtl' : 'ltr');
    await expect(root).toHaveCSS('display', 'flex');
    await expect(root).toHaveCSS('flex-direction', 'column');
    await expect(status).toHaveText(lang === 'fa' ? 'نمایش ۴ از ۶ طرح' : 'Showing 4 of 6 designs');
    await expect(bar).toHaveAttribute('aria-hidden', 'true');
    await expect(bar).toHaveCSS('block-size', '2px');
    await expect(fill).toHaveAttribute('style', 'inline-size: 67%;');
    const before = await bar.boundingBox();
    const portion = await fill.boundingBox();
    expect(Math.abs(portion.width / before.width - 0.67)).toBeLessThan(0.01);
    expect(
      Math.abs(
        lang === 'fa' ? portion.x + portion.width - before.x - before.width : portion.x - before.x
      )
    ).toBeLessThan(1);
    await expect(next).toHaveAttribute('href', '?page=2');
    const url = page.url();
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(status).toHaveText(lang === 'fa' ? 'نمایش ۶ از ۶ طرح' : 'Showing 6 of 6 designs');
    await expect(fill).toHaveAttribute('style', 'inline-size: 100%;');
    await expect(next).toHaveCount(0);
    expect(page.url()).toBe(url);
    const empty = page.locator('#empty');
    await expect(empty.locator('.ag-loadmore__fill')).toHaveAttribute(
      'style',
      'inline-size: 100%;'
    );
    await expect(empty.getByRole('button')).toHaveCount(0);
  });
}

test('a button without href loads the remaining items in place', async ({page}) => {
  await openComponent(page, 'LoadMore');
  const action = page.locator('#action');
  const status = action.getByRole('status');
  await expect(status).toHaveText('Showing 4 of 6 designs');
  await action.getByRole('button', {name: 'Show more'}).click();
  await expect(status).toHaveText('Showing 6 of 6 designs');
  await expect(action.getByRole('button', {name: 'Show more'})).toHaveCount(0);
});

test('busy keeps the button but blocks keyboard activation', async ({page}) => {
  await openComponent(page, 'LoadMore');
  const pending = page.getByRole('button', {name: 'Loading more'});
  await expect(pending).toHaveAttribute('aria-disabled', 'true');
  await pending.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(page.getByTestId('busy-presses')).toHaveText('0');
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'LoadMore');
});
