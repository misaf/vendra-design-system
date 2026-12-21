import {expect, test} from '@playwright/test';

const base = process.env.VF_BASE_PATH || '';
const copy = {
  en: {
    link: 'Contact',
    name: 'Name',
    email: 'Email',
    message: 'Message',
    submit: 'Send',
    required: 'Enter your name.',
    success: 'Message sent.',
    invalid: 'Review your message and details, then try sending again.',
    limited: 'Too many messages were sent.',
    failed: 'The studio’s service is temporarily unavailable.'
  },
  fa: {
    link: 'تماس',
    name: 'نام',
    email: 'ایمیل',
    message: 'پیام',
    submit: 'ارسال',
    required: 'نام خود را وارد کنید.',
    success: 'پیام ارسال شد.',
    invalid: 'پیام و اطلاعات خود را بررسی کنید و دوباره بفرستید.',
    limited: 'پیام‌های زیادی ارسال شده است.',
    failed: 'سرویس استودیو موقتاً در دسترس نیست.'
  }
};

for (const [locale, strings] of Object.entries(copy)) {
  test(
    'shows configured details and confirms only Laravel-accepted inquiries in ' + locale,
    async ({page}) => {
      await page.goto(base + '/' + locale + '/');
      const href = base + '/' + locale + '/contact/';
      const contactLink = page
        .getByRole('banner')
        .getByRole('link', {name: strings.link, exact: true});
      await expect(contactLink).toHaveAttribute('href', href);
      await contactLink.click();

      const main = page.getByRole('main');
      await expect(main.getByText('Shiraz', {exact: false})).toBeVisible();
      await expect(main.getByText('hello@flowers.example')).toBeVisible();
      await expect(main.locator('a[href="tel:+987132221100"]')).toBeVisible();
      await expect(main.locator('a[href="https://wa.me/989121112233"]')).toBeVisible();

      const name = main.getByRole('textbox', {name: strings.name, exact: true});
      const email = main.getByRole('textbox', {name: strings.email, exact: true});
      const message = main.getByRole('textbox', {name: strings.message, exact: true});
      const send = main.getByRole('button', {name: strings.submit, exact: true});
      await send.click();
      await expect(main.getByText(strings.required, {exact: true}).first()).toBeVisible();
      await name.fill('Staging fixture');
      await email.fill('contact-fixture@example.com');

      for (const [text, status, feedback] of [
        ['Invalid', 422, strings.invalid],
        ['Limited', 429, strings.limited],
        ['Outage', 502, strings.failed],
        ['Unexpected success', 502, strings.failed],
        ['Fixture inquiry', 204, strings.success]
      ]) {
        await message.fill(text);
        const submission = page.waitForResponse(
          response => new URL(response.url()).pathname === base + '/api/storefront-inquiries/'
        );
        await send.click();
        expect((await submission).status()).toBe(status);
        await expect(main.getByText(feedback, {exact: false})).toBeVisible();
        if (status !== 204) {
          await expect(message).toHaveValue(text);
          await expect(main.getByText(strings.success)).toHaveCount(0);
        }
      }
    }
  );
}

test('reuses the inquiry key when the accepted response is lost', async ({page}) => {
  const endpoint = base + '/api/storefront-inquiries/';
  let firstKey;
  await page.route(
    url => url.pathname === endpoint,
    async route => {
      firstKey = route.request().headers()['idempotency-key'];
      expect((await route.fetch()).status()).toBe(204);
      await route.abort();
    },
    {times: 1}
  );

  await page.goto(base + '/en/contact/');
  const main = page.getByRole('main');
  const message = main.getByRole('textbox', {name: 'Message', exact: true});
  const send = main.getByRole('button', {name: 'Send', exact: true});
  await main.getByRole('textbox', {name: 'Name', exact: true}).fill('Staging fixture');
  await main.getByRole('textbox', {name: 'Email', exact: true}).fill('contact-fixture@example.com');
  await message.fill('Inquiry with lost response');
  await send.click();
  await expect(main.getByRole('alert')).toBeVisible();
  await expect(message).toHaveValue('Inquiry with lost response');

  const retry = page.waitForResponse(response => new URL(response.url()).pathname === endpoint);
  await send.click();
  const response = await retry;
  expect(firstKey).toBeTruthy();
  expect(response.request().headers()['idempotency-key']).toBe(firstKey);
  expect(response.status()).toBe(204);
  await expect(main.getByText('Message sent.')).toBeVisible();
});

test('omits cleared contact details in a second deployment', async ({page}) => {
  await page.goto('http://127.0.0.1:3036' + base + '/en/contact/');
  const main = page.getByRole('main');
  await expect(main.getByText('Shiraz', {exact: false})).toBeVisible();
  await expect(main.locator('a[href="tel:+987133330000"]')).toBeVisible();
  await expect(main.getByText('hello@flowers.example')).toHaveCount(0);
  await expect(main.locator('a[href*="wa.me"]')).toHaveCount(0);
});
