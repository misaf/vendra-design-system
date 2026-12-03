import {test, expect} from '@playwright/test';
import {openSite, SITE, siteUrl} from '../helpers.mjs';

const languages = process.env.NEXT_PUBLIC_VF_STOREFRONT_LOCALES?.split(',') ?? [];
test.skip(!languages.includes('ar'), 'This suite uses the three-locale storefront build.');

test('the configured default and enabled locale routes are served by the build', async ({
  page,
  request
}) => {
  const primary = process.env.NEXT_PUBLIC_VF_STOREFRONT_DEFAULT_LOCALE ?? 'en';
  await page.goto(SITE);
  await expect(page).toHaveURL(url => url.pathname.endsWith('/' + primary + '/'));
  for (const locale of ['en', 'fa', 'ar']) {
    const response = await request.get(siteUrl('shop', locale, {cat: 'boxes'}));
    expect(response.status()).toBe(200);
  }
  expect((await request.get(siteUrl('shop', 'fa-AF'))).status()).toBe(404);
});

test('Arabic shopping keeps the locale while changing product options and adding to the bag', async ({
  page
}) => {
  const id = 'VF-7K2M4Q';
  await openSite(page, 'product', 'ar', {id, size: 'classic'});
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  const unit = page.locator('.vf-product-price .ag-price__now');
  await expect(unit).toContainText('٤٬٩٠٠٬٠٠٠');
  await expect(page.getByRole('heading', {level: 1})).toHaveText(id);
  await page.getByRole('button', {name: 'أكثر', exact: true}).click();
  await expect(page).toHaveURL(
    url => /\/ar\/product\//.test(url.pathname) && url.searchParams.get('qty') === '2'
  );
  await page.getByRole('button', {name: 'أضف إلى السلة', exact: true}).click();
  const confirmation = page.getByRole('dialog', {name: 'أضيف إلى سلتك'});
  await expect(confirmation).toBeVisible();
  await confirmation.getByRole('link').click();
  await expect(page).toHaveURL(/\/ar\/bag\/$/);
  await expect(page.locator('main h1')).toContainText('سلة');
  await page
    .getByRole('button', {name: 'متابعة إلى التوصيل', exact: true})
    .filter({visible: true})
    .first()
    .click();
  await expect(page).toHaveURL(/\/ar\/bag\/\?step=delivery/);
  await expect(page.locator('main h1')).toContainText('التوصيل');
});

test('the language picker preserves a nested route and its selected product size', async ({
  page
}, info) => {
  await openSite(page, 'product', 'en', {id: 'VF-7K2M4Q', size: 'classic'});
  if (info.project.name === 'mobile') {
    await page.getByRole('button', {name: 'Menu', exact: true}).click();
  }
  await page.locator('button[lang="ar"]:visible').click({timeout: 7500});
  await expect(page).toHaveURL(
    url =>
      /\/ar\/product\/VF-7K2M4Q\/$/.test(url.pathname) && url.searchParams.get('size') === 'classic'
  );
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    /\/ar\/product\/VF-7K2M4Q\/$/
  );
});
