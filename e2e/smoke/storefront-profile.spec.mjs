import {expect, test} from '@playwright/test';

const base = process.env.VF_BASE_PATH || '';
const productPath = base + '/en/product/PRICED-en/';

test('renders the deployed public profile alongside the live catalog', async ({page}) => {
  await page.goto(productPath);
  const footer = page.getByRole('contentinfo');
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Garden roses');
  await expect(page).toHaveTitle(/Rose & Garden/);
  await expect(footer.getByText('Shiraz, Iran')).toBeVisible();
  await expect(footer.getByText('Daily 09:00–18:00')).toBeVisible();
  await expect(footer.getByRole('link', {name: '+987132221100', exact: true})).toHaveAttribute(
    'href',
    'tel:+987132221100'
  );
  await expect(footer.getByRole('link', {name: '+989121112233', exact: true})).toHaveAttribute(
    'href',
    'tel:+989121112233'
  );
  await expect(footer.getByRole('link', {name: 'hello@flowers.example'})).toHaveAttribute(
    'href',
    'mailto:hello@flowers.example'
  );
  await expect(footer.getByRole('link', {name: 'Google Maps'})).toHaveAttribute(
    'href',
    /query=29.59%2C52.58$/
  );
  await expect(footer.getByRole('link', {name: 'WhatsApp'})).toHaveAttribute(
    'href',
    'https://wa.me/989121112233'
  );

  await page.goto(base + '/fa/product/PRICED-fa/');
  await expect(page).toHaveTitle(/باغ رز/);
  await expect(footer.getByRole('link', {name: 'باغ رز'})).toBeVisible();
});

test('loads edits and hides cleared values when the same build is started again', async ({
  page
}) => {
  await page.goto('http://127.0.0.1:3036' + productPath);
  const footer = page.getByRole('contentinfo');
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Garden roses');
  await expect(page).toHaveTitle(/Rose House/);
  await expect(footer.getByRole('link', {name: '+987133330000', exact: true})).toHaveAttribute(
    'href',
    'tel:+987133330000'
  );
  await expect(footer.getByText('Shiraz, Iran')).toBeVisible();
  await expect(
    footer.locator(
      'a[href^="mailto:"], a[href*="google.com/maps"], a[href*="wa.me"], a[href*="instagram.com"]'
    )
  ).toHaveCount(0);
  await expect(
    footer.locator('a[href="tel:+987132221100"], a[href="tel:+989129333034"]')
  ).toHaveCount(0);
});
