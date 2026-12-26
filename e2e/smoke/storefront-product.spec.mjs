import {expect, test} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {purchaseCustomers} from './customer-bag-fixture.mjs';

const origin = 'http://127.0.0.1:3036';
const locales = {
  en: {
    add: 'Add to bag',
    quantity: 'Quantity',
    more: 'More',
    less: 'Fewer',
    added: 'Added to your bag',
    existing: 'Already in your bag',
    signIn: 'Sign in to order',
    invalid: 'The price or available quantity has changed.',
    price: '500,000 Toman',
    viewBag: 'View bag',
    continue: 'Keep shopping'
  },
  fa: {
    add: 'افزودن به سبد',
    quantity: 'تعداد',
    more: 'بیشتر',
    less: 'کمتر',
    added: 'به سبد شما اضافه شد',
    existing: 'از قبل در سبد خرید شماست',
    signIn: 'برای سفارش وارد شوید',
    invalid: 'قیمت یا تعداد موجود تغییر کرده است',
    price: '۵۰۰٬۰۰۰ تومان',
    viewBag: 'مشاهدهٔ سبد',
    continue: 'ادامه خرید'
  }
};
for (const [lang, copy] of Object.entries(locales)) {
  test(`server-confirmed product purchases and retry semantics in ${lang}`, async ({
    page,
    context
  }) => {
    const customer = purchaseCustomers[lang === 'en' ? 0 : 1];
    await context.addCookies([
      {
        name: '__Host-vendra-customer-session',
        value: customer.sessionId,
        domain: '127.0.0.1',
        path: '/',
        secure: true,
        httpOnly: true,
        sameSite: 'Lax'
      }
    ]);
    await page.setViewportSize({width: lang === 'en' ? 1280 : 390, height: 900});
    // The test deployment uses a synthetic storefront Origin, while the browser is on loopback.
    // Forward test writes with that configured Origin; the real BFF still authenticates and validates them.
    await page.route(/\/api\/customer-(?:ordering\/\?action=bag|wishlist\/)$/, async route => {
      if (route.request().method() === 'GET') return route.continue();
      await new Promise(resolve => setTimeout(resolve, 300));
      const response = await route.fetch({
        headers: {...(await route.request().allHeaders()), origin: 'https://rosehouse.example.test'}
      });
      await route.fulfill({response});
    });
    await page.goto(`${origin}/${lang}/product/RICH/`);
    const main = page.getByRole('main');
    const qty = main.locator('.ag-qty__val');
    const action = page.getByRole('button', {name: copy.add, exact: true}).locator('visible=true');
    await expect(qty).toHaveValue(lang === 'fa' ? '۱' : '1');
    const save = main.getByRole('button', {
      name: lang === 'fa' ? 'ذخیره این طرح' : 'Save this design'
    });
    await expect(save).toHaveAttribute('aria-pressed', 'false');
    await save.click();
    await expect(save).toHaveAttribute('aria-pressed', 'true');
    await save.click();
    await expect(save).toHaveAttribute('aria-pressed', 'false');
    const inc = main.locator('.ag-qty button').last();
    for (let i = 0; i < 3; i++) await inc.click();
    await expect(qty).toHaveValue(lang === 'fa' ? '۴' : '4');
    await expect(inc).toBeDisabled();
    const refusal = page.waitForResponse(
      response =>
        response.request().method() === 'PUT' && response.url().includes('customer-ordering')
    );
    await action.click(); // Laravel refuses quantity four after stock changes.
    expect((await refusal).status()).toBe(422);
    await expect(main.getByRole('alert')).toContainText(copy.invalid);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const dec = main.locator('.ag-qty button').first();
    await dec.click();
    await dec.click();
    const writes = [];
    page.on('request', request => {
      if (request.method() === 'PUT' && request.url().includes('customer-ordering'))
        writes.push(request.postDataJSON());
    });
    await action.evaluate(button => {
      button.click();
      button.click();
    });
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(copy.added);
    await expect(dialog.locator('.ag-osum__name')).toHaveClass(/ag-osum__name--title/);
    if (lang === 'fa')
      await expect(dialog.locator('.ag-osum__name')).toHaveCSS('font-family', /Vazirmatn/);
    await expect(dialog).toContainText(copy.price);
    expect(writes).toEqual([{customerId: customer.id, productId: 71, quantity: 2, add: true}]);
    const output = 'e2e/test-results/product-parity';
    mkdirSync(output, {recursive: true});
    await dialog.screenshot({
      path: join(output, `laravel-confirmed-${lang}.png`),
      animations: 'disabled'
    });
    await dialog.locator('.vf-product-added button').last().click();
    await expect(dialog).toHaveCount(0);
    await expect(
      page.locator('.vf-product-selection-total, .vf-product-mobile-total').locator('visible=true')
    ).toContainText(copy.price);
    await expect(
      page.getByRole('link', {name: copy.viewBag, exact: true}).locator('visible=true')
    ).toBeVisible();
    await page.reload();
    await action.click();
    await expect(dialog).toContainText(copy.existing);
    await expect(dialog).toContainText(copy.price);
    expect(writes).toHaveLength(1);
  });

  test(`live product unavailable states and read-only ordering in ${lang}`, async ({page}) => {
    await page.goto(`${origin}/${lang}/product/SOLD-OUT/`);
    await expect(
      page
        .getByRole('button', {
          name: lang === 'fa' ? 'برای سفارش در دسترس نیست' : 'Unavailable to order'
        })
        .locator('visible=true')
    ).toBeDisabled();
    await page.goto(`${origin}/${lang}/product/UNPRICED-${lang}/`);
    await expect(
      page
        .getByRole('button', {
          name: lang === 'fa' ? 'برای سفارش در دسترس نیست' : 'Unavailable to order'
        })
        .locator('visible=true')
    ).toBeDisabled();
    await expect(page.locator('.vf-product-price')).toContainText(
      lang === 'fa' ? 'قیمت در دسترس نیست' : 'Price unavailable'
    );
    await page.goto(`http://127.0.0.1:3034/${lang}/product/RICH/`);
    await expect(page.getByRole('button', {name: copy.add, exact: true})).toHaveCount(0);
    await expect(page.locator('.vf-product-mobile-action')).toHaveCount(0);
  });

  for (const width of [390, 1280]) {
    for (const mode of ['demo', 'laravel']) {
      test(`shared product controls ${mode} ${lang} at ${width}px`, async ({page}, testInfo) => {
        if (mode === 'demo')
          await page.addInitScript(() => localStorage.setItem('vf-consent', 'essential'));
        await page.setViewportSize({width, height: 900});
        const port = mode === 'laravel' ? 3036 : lang === 'fa' ? 3040 : 3041;
        const token = mode === 'laravel' ? 'RICH' : 'VF-7K2M4Q';
        await page.goto(`http://127.0.0.1:${port}/${lang}/product/${token}/`);
        await expect(page.locator('html')).toHaveAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
        await expect(page.locator('#root')).not.toHaveAttribute('inert', '');
        await expect(page.getByRole('main').locator('.vf-product-heading')).toBeVisible();
        const action = page
          .getByRole('button', {name: copy.add, exact: true})
          .locator('visible=true');
        await expect(action).toBeVisible();
        if (mode === 'laravel') {
          await expect(
            page.locator('.vf-product-sizes, .vf-product-extras, .vf-product-save')
          ).toHaveCount(0);
        }
        const output = 'e2e/test-results/product-parity';
        mkdirSync(output, {recursive: true});
        const path = join(output, `${mode}-${lang}-${width}.png`);
        await page.screenshot({path, animations: 'disabled'});
        await testInfo.attach('product purchase', {path, contentType: 'image/png'});
        if (mode === 'laravel') {
          await action.click();
          await expect(
            page.getByRole('link', {name: copy.signIn, exact: true}).locator('visible=true')
          ).toBeVisible();
        }
      });
    }
  }
}
