import {expect, test} from '@playwright/test';

const deployments = [
  {port: 3038, locale: 'en', direction: 'ltr', brand: 'Rose & Garden'},
  {port: 3039, locale: 'fa', direction: 'rtl', brand: 'باغ رز'},
  {port: 3040, locale: 'fa', direction: 'rtl', brand: 'گل‌فروشی وندرا'},
  {port: 3041, locale: 'en', direction: 'ltr', brand: 'Vendra Florist'}
];

for (const {port, locale, direction, brand} of deployments) {
  for (const width of [390, 1280]) {
    test(`single-language ${locale} on deployment ${port} at ${width}px`, async ({page}) => {
      await page.setViewportSize({width, height: 900});
      const origin = `http://127.0.0.1:${port}`;
      const response = await page.goto(origin + '/');
      expect(response.status()).toBe(200);
      await expect(page).toHaveURL(origin + '/' + locale + '/');
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('html')).toHaveAttribute('dir', direction);
      await expect(page.locator('header').getByRole('link', {name: brand}).first()).toBeVisible();
      await expect(page.locator('.vf-shell-header-lang')).toHaveCount(0);
      // Existing disabled direct locale route currently responds with 404.
      const disabled = await page.request.get(
        origin + '/' + (locale === 'fa' ? 'en' : 'fa') + '/shop/'
      );
      expect(disabled.status()).toBe(404);
    });
  }
}

test('misconfigured intended Laravel deployment never renders the demo', async ({page}) => {
  const response = await page.goto('http://127.0.0.1:3042/en/shop/');
  expect(response.status()).toBeGreaterThanOrEqual(500);
  await expect(page.getByText('Vendra Florist', {exact: true})).toHaveCount(0);
});
