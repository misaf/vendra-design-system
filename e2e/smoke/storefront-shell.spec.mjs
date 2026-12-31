import {expect, test} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

const localized = {
  en: {
    shop: 'Shop',
    help: 'Help',
    faq: 'FAQ',
    category: 'Garden',
    seal: 'https://enamad.example.test/verify/rose',
    href: '/en/shop/garden/'
  },
  fa: {
    shop: 'فروشگاه',
    help: 'راهنما',
    faq: 'پرسش‌های متداول',
    category: 'گل‌های باغی',
    seal: 'https://enamad.example.test/verify/rose',
    href: '/fa/shop/%DA%AF%D9%84%E2%80%8C%D9%87%D8%A7%DB%8C-%D8%A8%D8%A7%D8%BA%DB%8C/'
  }
};

for (const lang of ['en', 'fa']) {
  for (const width of [390, 1280]) {
    for (const mode of ['demo', 'laravel']) {
      test(`shared ${mode} shell in ${lang} at ${width}px`, async ({page}, testInfo) => {
        await page.setViewportSize({width, height: 900});
        const port = mode === 'laravel' ? 3034 : lang === 'fa' ? 3040 : 3041;
        await page.goto(`http://127.0.0.1:${port}/${lang}/shop/`);
        await expect(page.locator('html')).toHaveAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
        await expect(page.locator('#root')).not.toHaveAttribute('inert', '');
        if (mode === 'demo') {
          // Settle the consent banner before clicking disclosures in the compact footer.
          const essential = page.getByRole('button', {
            name: lang === 'fa' ? 'فقط ضروری' : 'Essential only'
          });
          await expect(essential).toBeVisible();
          await essential.click();
          await expect(essential).toBeHidden();
        }
        const footer = page.getByRole('contentinfo');
        const copy = localized[lang];
        if (width === 390) {
          const shop = footer.getByRole('button', {name: copy.shop, exact: true});
          await shop.focus();
          await shop.press('Enter');
          await expect(shop).toHaveAttribute('aria-expanded', 'true');
          await footer.getByRole('button', {name: copy.help, exact: true}).click();
        }
        await expect(footer.getByRole('link', {name: copy.faq, exact: true})).toBeVisible();
        if (mode === 'laravel') {
          const link = footer.getByRole('link', {name: copy.category, exact: true});
          await expect(link).toBeVisible();
          expect(decodeURIComponent(await link.getAttribute('href'))).toBe(
            decodeURIComponent(copy.href)
          );
          const trustSeal = footer.locator('a[href="' + copy.seal + '"]');
          await expect(trustSeal).toBeVisible();
          await trustSeal.scrollIntoViewIfNeeded();
          await expect(trustSeal.locator('img')).toHaveCount(0);
          await expect(
            footer.getByText(lang === 'fa' ? 'پنهان' : 'Hidden', {exact: true})
          ).toHaveCount(0);
          await expect(
            footer.locator('#vf-consent-settings, #vf-consent-settings-mobile')
          ).toHaveCount(0);
          await expect(page.locator('.vf-shell-consent')).toHaveCount(0);
          await expect(footer.getByText('Vendra Florist', {exact: true})).toHaveCount(0);
        } else {
          await expect(
            footer.getByRole('link', {name: lang === 'fa' ? 'دسته‌گل' : 'Bouquets', exact: true})
          ).toBeVisible();
          await expect(
            footer.getByRole('button', {name: lang === 'fa' ? 'تنظیمات کوکی' : 'Cookie settings'})
          ).toBeVisible();
        }
        const output = 'e2e/test-results/shell-parity';
        mkdirSync(output, {recursive: true});
        for (const [part, locator] of [
          ['header', page.locator('header')],
          ['footer', footer]
        ]) {
          const path = join(output, `${part}-${mode}-${lang}-${width}.png`);
          await locator.screenshot({
            path,
            ...(part === 'footer'
              ? {
                  style:
                    '.vf-shell-header, .vf-shell-bottom-bar, .vf-shell-consent-bar, .ag-skip { visibility: hidden !important; }'
                }
              : {})
          });
          await testInfo.attach(`${part}-${mode}-${lang}-${width}`, {
            path,
            contentType: 'image/png'
          });
        }
      });
    }
  }
}

test('live shell with empty profile/categories and disabled integrations never shows fixtures', async ({
  page,
  request
}) => {
  const origin = 'http://127.0.0.1:3043';
  await page.goto(origin + '/en/shop/');
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByText('Vendra Florist', {exact: true})).toHaveCount(0);
  await expect(footer.locator('a[href^="tel:"], a[href^="mailto:"]')).toHaveCount(0);
  await expect(footer.locator('.vf-shell-footer-seals')).toHaveCount(0);
  await expect(
    footer.getByRole('navigation', {name: 'Shop', exact: true}).getByRole('link')
  ).toHaveCount(1);
  await expect(footer.getByRole('link', {name: 'Journal', exact: true})).toHaveCount(0);
  await expect(page.locator('header').getByRole('link', {name: 'Bag', exact: true})).toHaveCount(0);
  expect((await request.get(origin + '/en/journal/')).status()).toBe(404);
});

test('disabled locale redirects preserve stable product identity and translate published category and Journal slugs', async ({
  request
}) => {
  const origin = 'http://127.0.0.1:3038';
  for (const [source, target] of [
    ['/fa/product/PRICED-en/', '/en/product/PRICED-en/'],
    ['/fa/shop/' + encodeURIComponent('گل‌های-باغی') + '/?sort=low', '/en/shop/garden/?sort=low'],
    ['/fa/journal/' + encodeURIComponent('یادداشت‌های-باغ') + '/', '/en/journal/garden-notes/']
  ]) {
    const response = await request.get(origin + source, {maxRedirects: 0});
    expect(response.status()).toBe(307);
    const redirect = new URL(response.headers().location, origin);
    expect(redirect.pathname + redirect.search).toBe(target);
  }
  expect((await request.get(origin + '/fa/journal/not-found/', {maxRedirects: 0})).status()).toBe(
    404
  );
});

test('the language switch keeps the selected live category and its localized slug', async ({
  page
}) => {
  await page.setViewportSize({width: 390, height: 900});
  await page.goto('/en/shop/garden/');
  await page.locator('.vf-shell-mobile-lang').click();
  await expect(page).toHaveURL(new RegExp('/fa/shop/' + encodeURIComponent('گل‌های-باغی') + '/$'));
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});
