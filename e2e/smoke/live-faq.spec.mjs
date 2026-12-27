import {expect, test} from '@playwright/test';

const fixture = 'http://127.0.0.1:3035';
const secondTenant = 'http://127.0.0.1:3036';
const base = process.env.VF_BASE_PATH || '';

test('opens the locale-specific FAQ from the menu and renders active records in saved order', async ({
  page
}) => {
  for (const [locale, faqLabel, categories, questions, answer] of [
    [
      'en',
      'FAQ',
      ['Orders', 'Care'],
      ['Can I order in advance?', 'Can I add a card?', 'How do I care for roses?'],
      'Yes, you can.'
    ],
    [
      'fa',
      'پرسش‌های متداول',
      ['سفارش‌ها', 'نگهداری'],
      ['می‌توانم از قبل سفارش بدهم؟', 'می‌توانم کارت اضافه کنم؟', 'چگونه از رزها نگهداری کنم؟'],
      'بله، می‌توانید.'
    ]
  ]) {
    await page.setViewportSize({width: 1280, height: 900});
    await page.goto(base + '/' + locale + '/');
    const path = base + '/' + locale + '/faq/';
    const desktopLink = page.getByRole('banner').getByRole('link', {name: faqLabel, exact: true});
    await expect(desktopLink).toHaveAttribute('href', path);

    await page.setViewportSize({width: 390, height: 844});
    await page.getByRole('button', {name: locale === 'fa' ? 'منو' : 'Menu', exact: true}).click();
    const link = page.getByRole('dialog').getByRole('link', {name: faqLabel, exact: true});
    await expect(link).toHaveAttribute('href', path);
    await link.click();
    await expect(page).toHaveURL(path);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', {level: 2})).toHaveText([
      ...categories,
      locale === 'en' ? 'Still wondering?' : 'هنوز پرسشی دارید؟'
    ]);
    await expect(
      main.getByRole('link', {name: locale === 'en' ? 'Contact us' : 'تماس با ما'})
    ).toHaveAttribute('href', base + '/' + locale + '/contact/');
    await expect(main.getByRole('heading', {level: 3})).toHaveText(questions);
    const first = main.getByRole('button', {name: questions[0]});
    await first.click();
    await expect(main.getByRole('region', {name: questions[0]})).toHaveText(answer);
    await main.getByRole('button', {name: questions[1]}).click();
    await expect(main.getByRole('region', {name: questions[1]}).getByRole('link')).toHaveAttribute(
      'href',
      '/' + locale + '/contact/'
    );
    await expect(main.locator('img')).toHaveCount(0);

    const response = await page.goto(path);
    expect(response.status()).toBe(200);
    await expect(main.getByRole('heading', {level: 3})).toHaveText(questions);
  }
});

test('scopes FAQ requests to the configured tenant even when visitor headers name another tenant', async ({
  page
}) => {
  const response = await page.request.get(secondTenant + base + '/en/faq/', {
    headers: {Origin: 'https://florist.example.test', 'Accept-Language': 'fa'}
  });
  const html = await response.text();
  expect(response.status()).toBe(200);
  expect(html).toContain('Rose House question');
  expect(html).not.toContain('Can I order in advance?');
});

test('shows localized empty and retry states and refetches both collections on retry', async ({
  page,
  request
}) => {
  const main = page.getByRole('main');
  try {
    await request.get(fixture + '/faq-mode?mode=empty');
    await page.goto(base + '/fa/faq/');
    await expect(main.getByText('هنوز هیچ پرسش متداولی منتشر نشده است.')).toBeVisible();
    await expect(main.getByRole('heading', {level: 3})).toHaveCount(0);

    await request.get(fixture + '/faq-mode?mode=unavailable');
    await page.goto(base + '/en/faq/');
    await expect(
      main.getByText('Frequently asked questions are temporarily unavailable.')
    ).toBeVisible();
    await expect(main.getByRole('heading', {level: 3})).toHaveCount(0);
    await request.get(fixture + '/faq-mode');
    await main.getByRole('button', {name: 'Try again'}).click();
    await expect(main.getByRole('heading', {name: 'Can I order in advance?'})).toBeVisible();
  } finally {
    await request.get(fixture + '/faq-mode');
  }
});
