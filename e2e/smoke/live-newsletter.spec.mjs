import {expect, test} from '@playwright/test';

const base = process.env.VF_BASE_PATH || '';
const endpoint = base + '/api/newsletter-subscriptions/';
const copy = {
  en: {
    email: 'Email address',
    submit: 'Subscribe',
    done: 'is on the list',
    invalid: 'Enter an email address like name@example.com.',
    limited: 'Too many sign-up attempts.',
    failed: 'We couldn’t sign you up just now.'
  },
  fa: {
    email: 'نشانی ایمیل',
    submit: 'عضویت',
    done: 'در فهرست خبرنامه است',
    invalid: 'ایمیلی مانند name@example.com وارد کنید.',
    limited: 'تعداد تلاش‌ها برای عضویت زیاد بوده است.',
    failed: 'الان نتوانستیم عضویت را ثبت کنیم.'
  }
};

for (const [locale, strings] of Object.entries(copy)) {
  test(`confirms both new and existing tenant subscriptions in ${locale}`, async ({page}) => {
    // A previous demo submission cannot supply a live confirmation or suppress the form.
    await page.addInitScript(() => localStorage.setItem('vf-newsletter', 'demo@example.com'));
    for (const prefix of ['new', 'existing']) {
      await page.goto(`${base}/${locale}/`);
      const section = page.locator('.vf-home-newsletter');
      const email = `${prefix}-${locale}@example.com`;
      await section.getByRole('textbox', {name: strings.email}).fill(email);
      const result = page.waitForResponse(
        response => new URL(response.url()).pathname === endpoint
      );
      await section.getByRole('button', {name: strings.submit, exact: true}).click();
      expect((await result).status()).toBe(204);
      const status = section.getByRole('status');
      await expect(status).toContainText(email);
      await expect(status).toContainText(strings.done);
      await expect(status).toBeFocused();
      expect(await page.evaluate(() => localStorage.getItem('vf-newsletter'))).toBe(
        'demo@example.com'
      );
    }
  });

  test(`keeps the form open after invalid, throttled and failed writes in ${locale}`, async ({
    page
  }) => {
    await page.goto(`${base}/${locale}/`);
    const section = page.locator('.vf-home-newsletter');
    const field = section.getByRole('textbox', {name: strings.email});
    const submit = section.getByRole('button', {name: strings.submit, exact: true});
    await field.fill('invalid');
    await submit.click();
    await expect(section.getByText(strings.invalid)).toBeVisible();
    for (const [prefix, status, message] of [
      ['invalid..', 422, strings.invalid],
      ['limited', 429, strings.limited],
      ['outage', 502, strings.failed],
      ['unexpected', 502, strings.failed]
    ]) {
      const email = `${prefix}-${locale}@example.com`;
      await field.fill(email);
      const result = page.waitForResponse(
        response => new URL(response.url()).pathname === endpoint
      );
      await submit.click();
      expect((await result).status()).toBe(status);
      await expect(section.getByText(message, {exact: false})).toBeVisible();
      await expect(field).toHaveValue(email);
      await expect(field).toBeFocused();
      await expect(section.locator('#vf-news-done')).toHaveCount(0);
    }
  });
}

test('hides the form and rejects signup requests when the live integration is disabled', async ({
  page,
  request
}) => {
  const disabled = 'http://127.0.0.1:3036';
  await page.goto(disabled + base + '/en/');
  await expect(page.locator('.vf-home-newsletter')).toHaveCount(0);
  const result = await request.post(disabled + endpoint, {data: {email: 'new-en@example.com'}});
  expect(result.status()).toBe(404);
});
