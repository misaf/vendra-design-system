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
          await expect(scope.getByRole('slider')).toHaveCount(2);
          await expect(scope.getByRole('slider').last()).toHaveAttribute(
            'aria-valuetext',
            lang === 'fa' ? '۵۹۰٬۰۰۰ تومان' : '590,000 Toman'
          );
          await expect(
            scope.getByText(lang === 'fa' ? 'روز ارسال' : 'Delivery day', {exact: true})
          ).toHaveCount(0);
          await scope.getByRole('slider').last().press('Home');
          await expect(page).toHaveURL(/max=1(?:&|$)/);
          await expect(cards).toHaveCount(0);
          if (width === 390) {
            await scope
              .getByRole('button', {name: lang === 'fa' ? 'پاک کردن فیلترها' : 'Clear filters'})
              .click();
          } else {
            await main.locator('.ag-filterbar__clear').click();
          }
          await expect(page).not.toHaveURL(/max=/);
          await expect(cards).toHaveCount(2);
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

for (const lang of ['en', 'fa']) {
  test(`server price range and order compose with category and page in ${lang}`, async ({page}) => {
    const category = lang === 'fa' ? 'بزرگ' : 'large';
    const path = `http://127.0.0.1:3034/${lang}/shop/${encodeURIComponent(category)}/`;
    await page.goto(path + '?sort=high&min=300000&max=300000');
    const links = page.locator('.vf-shop-product-grid a.ag-product__link');
    await expect(links.first()).toHaveAttribute('href', `/${lang}/product/GARDEN-25/`);
    await page.getByRole('link', {name: lang === 'fa' ? 'صفحهٔ بعد' : 'Next page'}).click();
    await expect(page).toHaveURL(/min=300000&max=300000&sort=high&page=2/);
    await expect(links.first()).toHaveAttribute('href', `/${lang}/product/GARDEN-37/`);
    await page.goto(path + '?sort=low&max=240000');
    await expect(links.first()).toHaveAttribute('href', `/${lang}/product/GARDEN-1/`);
    await page.getByRole('link', {name: lang === 'fa' ? 'صفحهٔ بعد' : 'Next page'}).click();
    await expect(links.first()).toHaveAttribute('href', `/${lang}/product/GARDEN-13/`);
    await expect(
      page.getByRole('link', {name: lang === 'fa' ? 'صفحهٔ بعد' : 'Next page'})
    ).toHaveCount(0);
  });
}

for (const [lang, port] of [
  ['en', 3038],
  ['fa', 3039]
]) {
  test(`single-language Laravel price controls in ${lang}`, async ({page}) => {
    await page.goto(`http://127.0.0.1:${port}/${lang}/shop/?sort=high`);
    await expect(page.locator('html')).toHaveAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
    const sliders = page.locator('.vf-shop-sidebar').getByRole('slider');
    await expect(sliders).toHaveCount(2);
    await expect(sliders.last()).toHaveAttribute(
      'aria-valuetext',
      lang === 'fa' ? '۵۹۰٬۰۰۰ تومان' : '590,000 Toman'
    );
    const links = page.locator('.vf-shop-product-grid a.ag-product__link');
    await expect(links.first()).toHaveAttribute('href', `/${lang}/product/SOLD-OUT/`);
    await page.locator('.vf-shop-sorting').getByRole('button').click();
    await page
      .getByRole('option', {name: lang === 'fa' ? 'قیمت: کم به زیاد' : 'Price: low to high'})
      .click();
    await expect(page).toHaveURL(/sort=low/);
    await expect(links.first()).toHaveAttribute('href', `/${lang}/product/RICH/`);
  });
}
