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

test('untranslated pages use the configured Persian fallback in Arabic', async ({page}) => {
  test.skip(process.env.NEXT_PUBLIC_VF_STOREFRONT_DEFAULT_LOCALE !== 'fa');
  const id = 'VF-7K2M4Q';
  const description = page.locator('.vf-product-description');
  await openSite(page, 'product', 'fa', {id});
  const persian = await description.textContent();
  expect(persian).toBeTruthy();
  await openSite(page, 'product', 'ar', {id});
  await expect(description).toHaveAttribute('lang', 'fa');
  await expect(description).toHaveText(persian);

  const heading = page.getByRole('heading', {level: 1});
  await openSite(page, 'post', 'fa', {post: 'morning-at-the-studio'});
  const title = await heading.textContent();
  expect(title).toBeTruthy();
  await openSite(page, 'post', 'ar', {post: 'morning-at-the-studio'});
  await expect(heading).toHaveText(title);
});

for (const lang of ['en-GB', 'ar-EG']) {
  test(`regional saved cards confirm and undo a direct add (${lang})`, async ({page}) => {
    test.skip(!languages.includes(lang));
    const id = 'VF-3HX9TP';
    const line = () =>
      page.evaluate(id => window.__vfSite.state.bag.find(item => item.id === id) ?? null, id);
    await openSite(page, 'saved', lang, {ids: id});
    expect(await line()).toBeNull();
    const add = page.locator('.vf-saved-card', {hasText: id}).locator('.vf-saved-bag-action');
    await add.click();
    const added = page.getByRole('dialog');
    await expect(added).toBeVisible();
    await expect(added).toContainText(lang === 'ar-EG' ? 'باقة زهور' : 'Bouquet');
    await expect.poll(line).toMatchObject({qty: 1});
    const undo =
      lang === 'ar-EG' && process.env.NEXT_PUBLIC_VF_STOREFRONT_DEFAULT_LOCALE === 'fa'
        ? 'بازگردانی'
        : 'Undo';
    await added.getByRole('button', {name: undo, exact: true}).click();
    await expect(added).toHaveCount(0);
    await expect(add).toBeFocused();
    await expect.poll(line).toBeNull();
  });
}
