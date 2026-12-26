import {expect, test} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

for (const lang of ['en', 'fa']) {
  for (const width of [390, 1280]) {
    for (const mode of ['demo', 'laravel']) {
      test(`shared catalog ${mode} ${lang} at ${width}px`, async ({page}, testInfo) => {
        await page.setViewportSize({width, height: 900});
        if (mode === 'demo')
          await page.addInitScript(() => localStorage.setItem('vf-consent', 'essential'));
        const port = mode === 'laravel' ? 3034 : lang === 'fa' ? 3040 : 3041;
        await page.goto(`http://127.0.0.1:${port}/${lang}/shop/`);
        await expect(page.locator('html')).toHaveAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
        await expect(page.locator('#root')).not.toHaveAttribute('inert', '');
        const main = page.getByRole('main');
        const cards = main.locator('.vf-shop-product-grid .ag-product');
        await expect(cards.first()).toBeVisible();
        const filterName = lang === 'fa' ? 'فیلترها' : 'Filters';
        const stockName = lang === 'fa' ? 'فقط موجود' : 'In stock only';
        if (mode === 'laravel') {
          await expect(main.getByRole('heading', {level: 1})).toHaveText(
            lang === 'fa' ? 'فهرست گل‌ها' : 'Flower catalog'
          );
          await expect(cards.locator('.ag-product__fav')).toHaveCount(0);
        }
        if (width === 390) await main.getByRole('button', {name: filterName, exact: true}).click();
        const scope = width === 390 ? page.getByRole('dialog') : main.locator('.vf-shop-sidebar');
        const stock = scope.getByRole('switch', {name: stockName});
        await expect(scope.locator('label.ag-switch')).toBeVisible();
        if (mode === 'laravel') {
          await expect(scope.getByRole('slider')).toHaveCount(0);
          await expect(
            scope.getByText(lang === 'fa' ? 'روز ارسال' : 'Delivery day', {exact: true})
          ).toHaveCount(0);
        } else {
          await expect(scope.getByRole('slider').first()).toBeVisible();
        }
        await scope.locator('label.ag-switch').click();
        await expect(page).toHaveURL(/stock=1/);
        await expect(stock).toBeChecked();
        if (width === 390) {
          await scope.getByRole('button', {name: lang === 'fa' ? /^نمایش/ : /^Show/}).click();
          await expect(scope).toHaveCount(0);
        }
        if (mode === 'laravel') await expect(cards).toHaveCount(1);
        const output = 'e2e/test-results/catalog-parity';
        mkdirSync(output, {recursive: true});
        const shopPath = join(output, `${mode}-${lang}-${width}-shop.png`);
        await page.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'}));
        await page.screenshot({path: shopPath, animations: 'disabled'});
        await testInfo.attach('catalog shop', {path: shopPath, contentType: 'image/png'});
        const token = mode === 'laravel' ? 'RICH' : 'VF-4CJ6ZB';
        await page.goto(`http://127.0.0.1:${port}/${lang}/search/?q=${token}`);
        await expect(page.locator('.vf-search-results a')).toHaveCount(1);
        await expect(page.locator('.vf-search-results a')).toHaveAttribute(
          'href',
          `/${lang}/product/${token}/`
        );
        const searchPath = join(output, `${mode}-${lang}-${width}-search.png`);
        await page.screenshot({path: searchPath, animations: 'disabled'});
        await testInfo.attach('catalog search', {path: searchPath, contentType: 'image/png'});
      });
    }
  }
  test(`Laravel search distinguishes empty and failed collections in ${lang}`, async ({page}) => {
    const base = `http://127.0.0.1:3034/${lang}/search/`;
    await page.goto(base + '?q=missing-record');
    await expect(page.getByRole('main').locator('.vf-search-result')).toHaveCount(0);
    await expect(
      page.getByRole('button', {name: lang === 'fa' ? 'جستجوی دوباره' : 'Try another search'})
    ).toBeVisible();
    for (const query of ['CATALOG-ERROR', 'CATALOG-MALFORMED']) {
      await page.goto(base + '?q=' + query);
      await expect(page.getByRole('main').locator('.vf-search-result')).toHaveCount(0);
      await expect(
        page.getByRole('button', {name: lang === 'fa' ? 'تلاش دوباره' : 'Try again'})
      ).toBeVisible();
      await expect(
        page.getByRole('button', {name: lang === 'fa' ? 'جستجوی دوباره' : 'Try another search'})
      ).toHaveCount(0);
    }
  });
}
