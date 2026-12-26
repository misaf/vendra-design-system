import {expect, test} from '@playwright/test';

const base = process.env.VF_BASE_PATH || '';
const localized = {
  en: {
    direction: 'ltr',
    category: 'Garden',
    categorySlug: 'garden',
    emptyCategory: 'Empty',
    emptySlug: 'empty',
    empty: 'No products are available in this selection.',
    soldOut: 'Sold out',
    stockFilter: 'In stock only',
    featureUnavailable: 'This feature is currently unavailable.',
    name: 'Garden roses',
    description: 'A bouquet of fresh roses.',
    richDescription: ['Cut fresh each morning.', 'Arrange in a clean vase.'],
    price: '240,000 Toman',
    priceUnavailable: 'Price unavailable',
    orderingUnavailable: 'Online ordering is unavailable.',
    missing: 'Page not found',
    failure: 'The catalog is temporarily unavailable.',
    retry: 'Try again'
  },
  fa: {
    direction: 'rtl',
    category: 'گل‌های باغی',
    categorySlug: 'گل‌های-باغی',
    emptyCategory: 'خالی',
    emptySlug: 'خالی',
    empty: 'در این بخش محصولی موجود نیست.',
    featureUnavailable: 'این قابلیت در حال حاضر در دسترس نیست.',
    name: 'رزهای باغی',
    description: 'دسته‌گلی از رزهای تازه.',
    richDescription: ['هر صبح تازه چیده می‌شوند.', 'در گلدان تمیز بچینید.'],
    price: '۲۴۰٬۰۰۰ تومان',
    priceUnavailable: 'قیمت در دسترس نیست',
    orderingUnavailable: 'ثبت سفارش آنلاین در دسترس نیست.',
    missing: 'صفحه پیدا نشد',
    failure: 'فهرست محصولات موقتاً در دسترس نیست.',
    retry: 'تلاش دوباره'
  }
};

for (const [locale, strings] of Object.entries(localized)) {
  const productPath = code => base + '/' + locale + '/product/' + code + '/';

  test('shows the current price on the product page in ' + locale, async ({page}) => {
    const response = await page.goto(productPath('PRICED-' + locale));
    expect(response.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('html')).toHaveAttribute('dir', strings.direction);
    await expect(page.getByRole('heading', {level: 1})).toHaveText(strings.name);
    await expect(page.locator('.vf-product-description')).toHaveText(strings.description);
    await expect(page.locator('.vf-product-price')).toHaveText(strings.price);
  });

  test('shows only available, localized recently viewed products in ' + locale, async ({page}) => {
    const historyKey = 'vendra-live-recently-viewed:' + base;
    const recent = page.locator('.vf-product-recent');
    const history = () =>
      page.evaluate(key => JSON.parse(localStorage.getItem(key) || '[]'), historyKey);

    await page.goto(productPath('RICH'));
    await expect.poll(history).toContain('RICH');
    await expect(recent).toHaveCount(0);

    await page.goto(productPath('SOLD-OUT'));
    await expect.poll(history).toContain('SOLD-OUT');
    await page.evaluate(key => {
      const current = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify(['REMOVED', ...current]));
    }, historyKey);

    const otherStore = 'http://127.0.0.1:3036';
    await page.goto(otherStore + productPath('PRICED-' + locale));
    await expect.poll(history).toEqual(['PRICED-' + locale]);
    await expect(recent).toHaveCount(0);

    await page.goto(productPath('PRICED-' + locale));
    const previous = recent.getByRole('link', {
      name: strings.name + ' — ' + strings.price,
      exact: true
    });
    await expect(previous).toHaveAttribute('href', productPath('RICH'));
    await expect(recent.getByRole('link')).toHaveCount(1);

    await page.reload();
    await expect(previous).toBeVisible();
    await expect(recent.getByRole('link')).toHaveCount(1);
  });

  test('shows an existing product with no current price in ' + locale, async ({page}) => {
    const response = await page.goto(productPath('UNPRICED-' + locale));
    expect(response.status()).toBe(200);
    await expect(page.getByRole('heading', {level: 1})).toHaveText(strings.name);
    await expect(page.getByText(strings.priceUnavailable, {exact: true})).toBeVisible();
    await expect(page.getByText(strings.orderingUnavailable, {exact: true})).toBeVisible();
    await expect(page.locator('.vf-product-details button')).toHaveCount(0);
  });

  test('shares home, catalog and product layouts in ' + locale, async ({page}) => {
    if (locale === 'fa') await page.setViewportSize({width: 390, height: 844});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const storePath = base + '/' + locale;
    await page.goto(storePath + '/?tenant=fern&page=checkout');
    const shell = page.locator('.vf-shell-container');
    await expect(shell).toHaveAttribute('data-tenant', 'default');
    await expect(page.locator('html')).toHaveAttribute('dir', strings.direction);
    await expect(page.locator('.vf-shell-header')).toBeVisible();
    await expect(page.locator('.vf-shopping--home')).toBeVisible();
    await expect(page.locator('.vf-home-arrivals a.ag-product__link').first()).toHaveAttribute(
      'href',
      productPath('RICH')
    );
    const arrival = page.locator('.vf-home-arrivals .ag-product__name').first();
    await expect(arrival).toHaveText(strings.name);
    await expect(arrival).toHaveCSS(
      'font-family',
      locale === 'fa' ? /^Vazirmatn/ : /^ui-monospace/
    );
    await expect(
      shell.locator('a[href$="/bag/"], a[href$="/account/"], a[href$="/saved/"]')
    ).toHaveCount(0);
    await expect(page.locator('.ag-product__fav')).toHaveCount(0);
    await expect(page.locator('#vf-tenant-css')).toHaveCount(0);
    const category = page
      .getByRole('main')
      .getByRole('link', {name: strings.category, exact: true});
    const categoryImage = category.locator('img');
    await expect(categoryImage).toHaveAttribute(
      'src',
      base + '/api/storefront-media/?owner=category&record=42&media=62'
    );
    await categoryImage.scrollIntoViewIfNeeded();
    await expect.poll(() => categoryImage.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    const emptyCategory = page
      .getByRole('main')
      .getByRole('link', {name: strings.emptyCategory, exact: true});
    await expect(emptyCategory.locator('.ag-product__ph')).toBeVisible();
    await expect(emptyCategory.locator('img')).toHaveCount(0);
    await category.click();
    await expect(page).toHaveURL(
      storePath + '/shop/' + encodeURIComponent(strings.categorySlug) + '/'
    );
    await expect(page.locator('.vf-shopping--shop')).toBeVisible();
    await expect(page.locator('.vf-shop-product-grid .ag-product')).toHaveCount(1);
    await expect(page.locator('.ag-product__fav')).toHaveCount(0);

    const product = page.getByRole('link', {name: new RegExp(strings.name)});
    await expect(product).toHaveAttribute('href', productPath('RICH'));
    await expect(page.getByText(strings.price, {exact: false})).toBeVisible();
    await product.click();
    await expect(page.locator('.vf-product-columns')).toBeVisible();
    await expect(page.getByRole('heading', {level: 1})).toHaveText(strings.name);
    await expect(page.locator('.vf-product-columns img').first()).toHaveAttribute(
      'src',
      base + '/api/storefront-media/?owner=product&record=71&media=63'
    );
    for (const paragraph of strings.richDescription) {
      await expect(page.getByText(paragraph, {exact: true})).toBeVisible();
    }
    await expect(page.getByText(strings.orderingUnavailable, {exact: true})).toBeVisible();
    await expect(page.locator('.vf-product-details form')).toHaveCount(0);
    await expect(page.locator('.vf-product-save')).toHaveCount(0);
    await expect(shell).toHaveAttribute('data-tenant', 'default');
    expect(errors).toEqual([]);

    if (locale === 'fa') {
      await page.locator('.vf-shell-mobile-lang').click();
      await expect(page).toHaveURL(base + '/en/product/RICH/');
      await expect(page.getByRole('heading', {level: 1})).toHaveText(localized.en.name);
      await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    }
  });

  test('serves same-origin category and product media in ' + locale, async ({page}) => {
    if (locale === 'fa') await page.setViewportSize({width: 390, height: 844});
    const storePath = base + '/' + locale;
    await page.goto(storePath + '/');
    const category = page.getByRole('link', {name: strings.category, exact: true});
    const image = category.locator('img');
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    await expect(image).toHaveAttribute(
      'src',
      base + '/api/storefront-media/?owner=category&record=42&media=62'
    );
    await page.goto(storePath + '/shop/' + encodeURIComponent(strings.categorySlug) + '/');
    const productCard = page.locator('.vf-shop-product-grid img').first();
    await expect(productCard).toHaveAttribute(
      'src',
      base + '/api/storefront-media/?owner=product&record=71&media=63'
    );
    await productCard.evaluate(img => img.decode());
    await page.goto(productPath('RICH'));
    const gallery = page.locator('.vf-product-columns .ag-gallery img');
    await expect(gallery.first()).toHaveAttribute('srcset', /variant=480 480w$/);
    await gallery.first().evaluate(img => img.decode());
    const missingImage = gallery.nth(1);
    // Explicitly load the second slide without depending on the browser's lazy-loading distance.
    await missingImage.evaluate(img => {
      img.loading = 'eager';
    });
    await expect(missingImage).toHaveAttribute('src', base + '/assets/placeholder.svg');
    await expect.poll(() => missingImage.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    await expect
      .poll(() => gallery.first().evaluate(img => img.currentSrc))
      .toMatch(/variant=480$/);
    expect(await page.content()).not.toContain('private-admin.invalid');
  });

  test('shows active localized product categories on Home in ' + locale, async ({page}) => {
    await page.goto(base + '/' + locale + '/');
    const cards = page.locator('.vf-home-arrivals .ag-product');
    const card = code =>
      cards.filter({has: page.locator(`a.ag-product__link[href="${productPath(code)}"]`)});
    await expect(card('RICH').locator('.ag-product__sub')).toHaveText(strings.category);
    await expect(card('SOLD-OUT').locator('.ag-product__sub')).toBeEmpty();
  });

  test('shows localized product categories in Shop and Search in ' + locale, async ({page}) => {
    await page.goto(base + '/' + locale + '/shop/');
    const cards = page.locator('.vf-shop-product-grid .ag-product');
    await expect(cards.first().locator('.ag-product__sub')).toHaveText(strings.category);
    await expect(cards.nth(1).locator('.ag-product__sub')).toBeEmpty();

    await page.goto(base + '/' + locale + '/search/?q=RICH');
    const subtitle = page.locator('.vf-search-result .vf-search-subtitle');
    await expect(subtitle).toHaveText(strings.category);

    await page.goto(base + '/' + locale + '/search/?q=SOLD-OUT');
    await expect(subtitle).toBeEmpty();
  });

  test('pages a large Laravel category in ' + locale, async ({page}) => {
    const slug = locale === 'fa' ? 'بزرگ' : 'large';
    const shopPath = base + '/' + locale + '/shop/';
    await page.goto(shopPath);
    const cards = page.locator('.vf-shop-product-grid .ag-product');
    const links = cards.locator('a.ag-product__link');
    await expect(links.first()).toHaveAttribute('href', productPath('RICH'));
    await expect(cards.first()).toContainText(strings.price);
    await page.goto(shopPath + encodeURIComponent(slug) + '/');
    await expect(cards).toHaveCount(12);
    await expect(links.first()).toHaveAttribute('href', productPath('GARDEN-1'));
    await expect(cards.first()).toContainText(strings.price);
    await page.getByRole('link', {name: locale === 'fa' ? 'صفحهٔ بعد' : 'Next page'}).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(cards).toHaveCount(12);
    await expect(links.first()).toHaveAttribute('href', productPath('GARDEN-13'));
    await expect(cards.first()).toContainText(strings.price);
    await expect(cards.first().locator('.ag-product__sub')).toHaveText(
      locale === 'fa' ? 'باغ بزرگ' : 'Large garden'
    );
    await page.getByRole('link', {name: locale === 'fa' ? 'صفحهٔ قبل' : 'Previous page'}).click();
    await expect(links.first()).toHaveAttribute('href', productPath('GARDEN-1'));
    const sort = page.locator('.vf-shop-sorting').getByRole('button');
    await sort.click();
    await page.getByRole('option', {name: locale === 'fa' ? 'جدیدترین' : 'Newest'}).click();
    await expect(page).toHaveURL(/sort=newest/);
    await expect(links.first()).toHaveAttribute('href', productPath('GARDEN-765'));
  });

  test('keeps an empty live category empty in ' + locale, async ({page}) => {
    const response = await page.goto(
      `${base}/${locale}/shop/${encodeURIComponent(strings.emptySlug)}/`
    );
    expect(response.status()).toBe(200);
    await expect(page.getByText(strings.empty, {exact: true})).toBeVisible();
    await expect(page.locator('.ag-product')).toHaveCount(0);
  });

  if (locale === 'fa') {
    test('styles Persian titles by their field role in live shop cards', async ({page}) => {
      await page.goto(base + '/fa/shop/');
      const headings = page.locator('.vf-shop-product-grid .ag-product__name');
      await expect(headings.first()).toHaveText('رزهای باغی');
      await expect(headings.first()).toHaveCSS('font-family', /^Vazirmatn/);

      await page.goto(base + '/fa/shop/' + encodeURIComponent('بزرگ') + '/');
      for (const [index, title] of ['رز باغی 1', '000028'].entries()) {
        const heading = headings.nth(index);
        await expect(heading).toHaveText(title);
        await expect(heading).toHaveCSS('font-family', /^Vazirmatn/);
        await expect(heading).toHaveCSS('font-variant-numeric', 'normal');
        await expect(heading).toHaveCSS('letter-spacing', 'normal');
        await expect(heading.locator('a')).toHaveCSS('direction', 'rtl');
      }

      const fallback = headings.nth(2);
      await expect(fallback).toHaveText('GARDEN-3');
      await expect(fallback).toHaveCSS('font-family', /^ui-monospace/);
      await expect(fallback).toHaveCSS('font-variant-numeric', /slashed-zero/);
      await expect(fallback.locator('a')).toHaveCSS('direction', 'ltr');
    });

    test('shows the English document when the Persian description is absent', async ({page}) => {
      const response = await page.goto(productPath('ENGLISH-ONLY-' + locale));
      expect(response.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
      for (const text of localized.en.richDescription) {
        const paragraph = page.getByRole('paragraph').and(page.getByText(text, {exact: true}));
        await expect(paragraph).toBeVisible();
        await expect(paragraph).toHaveAttribute('lang', 'en');
      }
    });
  }

  test(
    'keeps commerce routes read-only in a live catalog in ' + locale,
    async ({page, request}) => {
      const writes = [];
      page.on('request', request => {
        if (request.method() !== 'GET') writes.push(request.url());
      });
      for (const segment of [
        'bag/',
        'checkout/',
        'checkout/?payment=return&order=DEMO1234&result=paid',
        'signin/',
        'account/',
        'saved/',
        'track/'
      ]) {
        const path = base + '/' + locale + '/' + segment;
        const response = await page.goto(path);
        expect(response.status(), path).toBe(200);
        await expect(page).toHaveURL(url => url.pathname + url.search === path);
        await expect(page.getByRole('heading', {level: 1})).toHaveText(
          /^(bag|checkout)/.test(segment) ? strings.orderingUnavailable : strings.featureUnavailable
        );
        await expect(page.locator('main form')).toHaveCount(0);
        await expect(page.locator('main button, main input')).toHaveCount(0);
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(url => url.pathname + url.search === path);
      }
      expect(await page.evaluate(() => typeof window.__vfRuntime)).toBe('undefined');
      expect(writes).toEqual([]);
      const recorded = await request.get('http://127.0.0.1:3035/writes');
      expect(await recorded.json()).toEqual([]);
    }
  );

  test('returns HTTP 404 for a missing product in ' + locale, async ({page}) => {
    const response = await page.goto(productPath('MISSING-' + locale));
    expect(response.status()).toBe(404);
    await expect(page.getByRole('heading', {level: 1})).toHaveText(strings.missing);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => typeof window.__vfRuntime)).toBe('undefined');
  });

  test('returns HTTP 404 for missing catalog routes in ' + locale, async ({page}) => {
    for (const segment of ['shop/unknown-category/', 'unknown-route/']) {
      const path = base + '/' + locale + '/' + segment;
      const response = await page.goto(path);
      expect(response.status(), path).toBe(404);
      await expect(page.getByRole('heading', {level: 1})).toHaveText(strings.missing);
    }
  });

  for (const [failure, description] of [
    ['ERROR', 'an upstream 503'],
    ['TIMEOUT', 'a backend timeout']
  ]) {
    test(
      'retries the product lookup after ' + description + ' in ' + locale,
      async ({page}, info) => {
        const path = productPath([failure, locale, info.repeatEachIndex, info.retry].join('-'));
        const response = await page.goto(path);
        expect(response.status()).toBe(200);
        const heading = page.getByRole('heading', {level: 1});
        await expect(heading).toHaveText(strings.failure);
        const retry = page.getByRole('button', {name: strings.retry});
        await retry.click();
        await expect(heading).toHaveText(strings.name);
        await expect(page.getByText(strings.price, {exact: true})).toBeVisible();
      }
    );
  }
}

test('filters and searches the Laravel catalog without sample products', async ({page}) => {
  await page.goto(base + '/en/shop/');
  await expect(page.locator('.vf-shop-product-grid .ag-product')).toHaveCount(2);
  await expect(page.getByText(localized.en.soldOut, {exact: true})).toBeVisible();
  await page.getByRole('button', {name: localized.en.stockFilter}).click();
  await expect(page).toHaveURL(/stock=1/);
  await expect(page.locator('.vf-shop-product-grid .ag-product')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.vf-shop-product-grid .ag-product')).toHaveCount(1);

  await page.goto(base + '/en/search/?q=RICH');
  const results = page.locator('.vf-search-results');
  await expect(results.getByRole('link')).toHaveCount(1);
  await expect(results.getByRole('link')).toHaveAttribute('href', base + '/en/product/RICH/');
  await page.locator('#vf-q').fill('VF-7K2M4Q');
  await expect(results).toHaveCount(0);
  await expect(page).toHaveURL(/q=VF-7K2M4Q/);
});

test('redirects legacy product links by ID to the same locale and current token', async ({
  request
}) => {
  for (const [locale, slug] of [
    ['en', '71-old-title'],
    ['fa', '71-رزهای-قدیمی'],
    ['en', '71']
  ]) {
    const response = await request.get(`${base}/${locale}/products/${encodeURIComponent(slug)}/`, {
      maxRedirects: 0
    });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe(`${base}/${locale}/product/RICH/`);
  }
});

test('redirects legacy listings with the localized category and supported filters', async ({
  request
}) => {
  const cases = [
    ['/en/products/', '/en/shop/?sort=newest'],
    [
      '/en/products/?category=all&sort=newest&availability=in-stock',
      '/en/shop/?stock=1&sort=newest'
    ],
    [
      '/fa/products/?category=garden&availability=in-stock',
      '/fa/shop/' + encodeURIComponent(localized.fa.categorySlug) + '/?stock=1&sort=newest'
    ],
    [
      '/en/products/?category=' + encodeURIComponent(localized.fa.categorySlug),
      '/en/shop/garden/?sort=newest'
    ],
    ['/fa/products/?search=%D8%B1%D8%B2', '/fa/search/?q=%D8%B1%D8%B2']
  ];
  for (const [source, target] of cases) {
    const response = await request.get(base + source, {maxRedirects: 0});
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe(base + target);
  }
});

test('distinguishes missing legacy items from a retryable catalog failure', async ({request}) => {
  for (const [path, status] of [
    ['/en/products/999-unknown/', 404],
    ['/en/products/invalid/', 404],
    ['/en/products/?category=hidden', 404],
    ['/en/products/?category=unknown', 404],
    ['/en/products/998-retry/', 503]
  ]) {
    const response = await request.get(base + path, {maxRedirects: 0});
    expect(response.status()).toBe(status);
    expect(response.headers().location).toBeUndefined();
    expect(response.headers()['cache-control']).toBe('no-store');
  }
});
