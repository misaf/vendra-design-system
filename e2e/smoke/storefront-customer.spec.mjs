import {expect, test} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {customerBags} from './customer-bag-fixture.mjs';
import {scanAxe} from '../helpers.mjs';

const output = 'e2e/test-results/customer-parity';
const cookieName = '__Host-vendra-customer-session';
const copy = {
  en: {
    signIn: 'Sign in',
    email: 'Email',
    password: 'Password',
    account: 'Account',
    out: 'Sign out',
    invalid: 'We couldn’t sign you in',
    limited: 'Too many attempts',
    failure: 'Account access is temporarily unavailable',
    saved: 'Saved',
    orders: 'Orders',
    remove: 'Remove from saved',
    product: 'Garden roses',
    guest: 'Sign in to see your account.',
    phone: 'Mobile'
  },
  fa: {
    signIn: 'ورود',
    email: 'ایمیل',
    password: 'رمز عبور',
    account: 'حساب کاربری',
    out: 'خروج',
    invalid: 'ایمیل یا رمز عبور پذیرفته نشد.',
    limited: 'تعداد تلاش‌ها زیاد است.',
    failure: 'دسترسی به حساب ممکن نیست.',
    saved: 'ذخیره‌ها',
    orders: 'سفارش‌ها',
    remove: 'حذف از ذخیره‌ها',
    product: 'رزهای باغی',
    guest: 'برای مشاهده حساب خود وارد شوید.',
    phone: 'موبایل'
  }
};
async function writeOrigin(page) {
  // The browser runs on loopback; the configured storefront Origin is used only on fixture writes.
  await page.route(/\/api\/customer-(session|wishlist)\/(?:\?.*)?$/, async route => {
    if (route.request().method() === 'GET') return route.continue();
    await new Promise(resolve => setTimeout(resolve, 200));
    const response = await route.fetch({
      headers: {...(await route.request().allHeaders()), origin: 'https://rosehouse.example.test'}
    });
    await route.fulfill({response});
  });
}
async function capture(page, testInfo, name) {
  mkdirSync(output, {recursive: true});
  const original = page.viewportSize();
  for (const width of [390, 1280]) {
    await page.setViewportSize({width, height: 900});
    await expect(page.getByRole('main').getByRole('heading', {level: 1})).toBeVisible();
    const path = join(output, name + '-' + width + '.png');
    await page.screenshot({path, animations: 'disabled'});
    await testInfo.attach(name + ' ' + width, {path, contentType: 'image/png'});
    if (name.startsWith('laravel-'))
      expect(await scanAxe(page, {restoreBottomBar: true}), name + ' ' + width).toEqual([]);
  }
  await page.setViewportSize(original);
}

async function cookie(context, value) {
  await context.addCookies([
    {
      name: cookieName,
      value,
      domain: '127.0.0.1',
      path: '/',
      secure: true,
      httpOnly: true,
      sameSite: 'Lax'
    }
  ]);
}
for (const lang of ['en', 'fa']) {
  const t = copy[lang];
  const origin = `http://127.0.0.1:${lang === 'en' ? 3044 : 3045}/${lang}/`;
  const email = `customer-${lang === 'en' ? 105 : 106}@example.com`;
  test(`authenticated identity and saved mutation lifecycle ${lang}`, async ({
    page,
    context
  }, info) => {
    await writeOrigin(page);
    await page.setViewportSize({width: lang === 'fa' ? 390 : 1280, height: 900});
    await page.goto(origin + 'saved/');
    const main = page.getByRole('main');
    await expect(main.getByRole('link', {name: t.signIn, exact: true})).toBeVisible();
    await expect(main.getByRole('button', {name: t.remove, exact: true})).toHaveCount(0);
    await page.goto(origin + 'account/');
    await expect(main.getByText(t.guest)).toBeVisible();
    await main.getByRole('link', {name: t.signIn, exact: true}).click();
    await expect(main.getByRole('heading', {name: t.signIn})).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
    await capture(page, info, `laravel-${lang}-signin`);
    await main.getByRole('textbox', {name: t.email, exact: true}).fill(email);
    const password = main.getByLabel(t.password, {exact: true});
    const submit = main.getByRole('button', {name: t.signIn, exact: true});
    for (const [value, status, message] of [
      ['wrong', 401, t.invalid],
      ['limited', 429, t.limited],
      ['outage', 502, t.failure]
    ]) {
      await password.fill(value);
      const result = page.waitForResponse(
        r => r.request().method() === 'POST' && r.url().includes('customer-session')
      );
      await submit.click();
      await expect(submit).toBeDisabled();
      expect((await result).status()).toBe(status);
      await expect(main.getByRole('alert')).toContainText(message);
      await expect(page).toHaveURL(origin + 'signin/');
    }
    await password.fill('fixture password');
    await submit.click();
    await expect(page).toHaveURL(origin + 'account/');
    await expect(main.getByText(email, {exact: true})).toBeVisible();
    const cookies = await context.cookies();
    expect(cookies.find(c => c.name === cookieName)).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'Lax'
    });
    // The account HTML contains no serialized private identity; only the same-origin private read supplies it.
    const direct = await context.request.get(origin + 'account/');
    expect(await direct.text()).not.toContain(email);
    await expect(main.getByRole('tab', {name: t.orders, exact: true})).toBeVisible();
    await expect(
      main.getByText('ORD-FIXTURE-' + (lang === 'en' ? 105 : 106), {exact: true}).first()
    ).toBeVisible();
    await capture(page, info, `laravel-${lang}-account`);
    await page.goto(origin + 'product/RICH/');
    const save = main.getByRole('button', {
      name: lang === 'fa' ? 'ذخیره این طرح' : 'Save this design'
    });
    await expect(save).toHaveAttribute('aria-pressed', 'false');
    await save.click();
    await expect(save).toHaveAttribute('aria-pressed', 'true');
    await page.goto(origin + 'saved/');
    await expect(main.getByText(t.product, {exact: true})).toBeVisible();
    await expect(main.getByRole('link', {name: t.product})).toHaveAttribute(
      'href',
      '/' + lang + '/product/RICH/'
    );
    await capture(page, info, `laravel-${lang}-saved`);
    await page.goto(origin + 'account/');
    await expect(main.getByText(email, {exact: true})).toBeVisible();
    await main.getByRole('tab', {name: t.saved, exact: true}).click();
    await expect(main.getByText(t.product, {exact: true})).toBeVisible();
    const remove = main.getByRole('button', {name: t.remove, exact: true});
    await remove.click();
    await expect(remove).toBeDisabled();
    await expect(page.getByRole('alert')).toContainText(
      lang === 'en'
        ? 'We couldn’t update your saved products.'
        : 'به‌روزرسانی محصولات ذخیره‌شده ممکن نبود.'
    );
    await expect(main.getByText(t.product, {exact: true})).toBeVisible();
    await remove.click();
    await expect(main.getByText(t.product, {exact: true})).toHaveCount(0);
    await page.goto(origin + 'saved/');
    await expect(main.getByText(t.product, {exact: true})).toHaveCount(0);
    await page.goto(origin + 'product/RICH/');
    await expect(save).toHaveAttribute('aria-pressed', 'false');
    await save.click();
    await expect(save).toHaveAttribute('aria-pressed', 'true');
    await page.goto(origin + 'saved/');
    await expect(main.getByText(t.product, {exact: true})).toBeVisible();
    await main.getByRole('button', {name: t.remove, exact: true}).click();
    await expect(main.getByText(t.product, {exact: true})).toHaveCount(0);
    await expect(
      main.getByRole('link', {name: lang === 'en' ? 'Browse the shop' : 'رفتن به فروشگاه'})
    ).toBeFocused();
    await page.goto(origin + 'account/');
    await expect(main.getByText(email, {exact: true})).toBeVisible();
    const out = main.getByRole('button', {name: t.out, exact: true});
    await out.click();
    await expect(main.getByRole('alert')).toContainText(t.failure);
    expect((await context.cookies()).find(c => c.name === cookieName)).toBeTruthy();
    await out.click();
    await expect(page).toHaveURL(origin + 'signin/');
    expect((await context.cookies()).find(c => c.name === cookieName)).toBeUndefined();
    await page.goBack();
    await expect(main.getByText(email, {exact: true})).toHaveCount(0);
  });
  test(`expiry and customer switch clear private account state ${lang}`, async ({
    page,
    context
  }) => {
    await cookie(context, customerBags[0].sessionId);
    await page.goto(origin + 'account/');
    const main = page.getByRole('main');
    await expect(main.getByText('customer-101@example.com', {exact: true})).toBeVisible();
    await cookie(context, customerBags[1].sessionId);
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(main.getByText('customer-102@example.com', {exact: true})).toBeVisible();
    await expect(main.getByText('customer-101@example.com', {exact: true})).toHaveCount(0);
    await cookie(context, 'f'.repeat(64));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(main.getByText(t.guest)).toBeVisible();
    await expect(main.getByText('customer-102@example.com', {exact: true})).toHaveCount(0);
    await expect(main.getByRole('tab')).toHaveCount(0);
  });
  test(`demo account and saved presentation ${lang}`, async ({page}, info) => {
    await page.addInitScript(() => localStorage.setItem('vf-consent', 'essential'));
    await page.setViewportSize({width: lang === 'fa' ? 390 : 1280, height: 900});
    const demo = `http://127.0.0.1:${lang === 'fa' ? 3040 : 3041}/${lang}/`;
    await page.goto(demo + 'signin/');
    const main = page.getByRole('main');
    await expect(main.locator('#vf-phone')).toBeVisible();
    await capture(page, info, `demo-${lang}-signin`);
    await main.locator('#vf-phone').fill('09121234567');
    await main.getByRole('button').first().click();
    await main.locator('#vf-code').fill('12345');
    await page.goto(demo + 'account/');
    await expect(main.getByRole('button', {name: t.out, exact: true})).toBeVisible();
    await capture(page, info, `demo-${lang}-account`);
    await page.goto(demo + 'saved/');
    await expect(main.getByRole('heading', {level: 1})).toBeVisible();
    await capture(page, info, `demo-${lang}-saved`);
  });
}
