import {expect, test} from '@playwright/test';

const fixture = 'http://127.0.0.1:3035';
const base = process.env.VF_BASE_PATH || '';
const persianPost = base + '/fa/journal/' + encodeURIComponent('یادداشت‌های-باغ') + '/';

test('browses published tenant articles and switches to the localized article slug', async ({
  page
}) => {
  await page.goto(base + '/en/');
  await expect(
    page.locator('header').getByRole('link', {name: 'Journal', exact: true})
  ).toBeVisible();
  await expect(page.locator('main a[href*="/journal/morning-at-the-studio/"]')).toHaveCount(0);
  await page.locator('header').getByRole('link', {name: 'Journal', exact: true}).click();
  const main = page.getByRole('main');
  await expect(main.getByText('Fresh notes from our tenant garden.')).toBeVisible();
  await expect(main.getByText('Unpublished article')).toHaveCount(0);
  await main.getByRole('link', {name: 'Notes from the garden'}).click();
  await expect(page).toHaveURL(/\/en\/journal\/garden-notes\/$/);
  await expect(main.getByRole('heading', {name: 'Notes from the garden'})).toBeVisible();
  await expect(main.getByRole('heading', {name: 'Choosing a vase'})).toBeVisible();
  await expect(main.locator('ol li')).toHaveText('Rinse the vase.');
  await expect(main.locator('blockquote')).toHaveText('Change the water daily.');
  await expect(main.getByRole('img', {name: 'Garden roses cover'})).toBeVisible();

  await page.locator('header').getByRole('button', {name: 'فا', exact: true}).click();
  await expect(page).toHaveURL(persianPost);
  await expect(main.getByRole('heading', {name: 'یادداشت‌هایی از باغ'})).toBeVisible();
  await expect(main.getByText('یادداشت‌های تازه از باغ فروشگاه.')).toBeVisible();
  await expect(main.getByRole('img', {name: 'تصویر رزهای باغ'})).toBeVisible();
  await main.getByRole('link', {name: 'دفترچه', exact: true}).click();
  await expect(main.getByRole('link', {name: 'یادداشت‌هایی از باغ'})).toHaveAttribute(
    'href',
    persianPost
  );
  await expect(main.getByText('An English-only article')).toHaveCount(0);
});

test('switches to the destination journal when an article has no localized slug', async ({
  page
}) => {
  await page.goto(base + '/en/journal/english-only/');
  await expect(page.getByRole('heading', {name: 'An English-only article'})).toBeVisible();
  await page.locator('header').getByRole('button', {name: 'فا', exact: true}).click();
  await expect(page).toHaveURL(base + '/fa/journal/');
});

test('returns not found for missing, inactive and demo-only posts', async ({page}) => {
  for (const path of ['unpublished', 'missing', 'morning-at-the-studio']) {
    const response = await page.goto(base + '/en/journal/' + path + '/');
    expect(response.status()).toBe(404);
    await expect(page.getByRole('main').getByRole('heading', {level: 1})).toBeVisible();
    await expect(page.getByText('Unpublished article')).toHaveCount(0);
  }
});

test('shows an empty journal without sample posts', async ({page, request}) => {
  await request.get(fixture + '/journal-mode?mode=empty');
  try {
    await page.goto(base + '/fa/journal/');
    const main = page.getByRole('main');
    await expect(main.getByText('هنوز مطلبی منتشر نشده است')).toBeVisible();
    await expect(main.locator('article')).toHaveCount(0);
  } finally {
    await request.get(fixture + '/journal-mode');
  }
});

test('shows retryable journal and article load failures', async ({page, request}) => {
  await request.get(fixture + '/journal-mode?mode=unavailable');
  try {
    await page.goto(base + '/en/journal/');
    await expect(
      page.getByRole('heading', {name: 'The journal is temporarily unavailable'})
    ).toBeVisible();
    await request.get(fixture + '/journal-mode');
    await page.getByRole('button', {name: 'Try again'}).click();
    await expect(page.getByRole('link', {name: 'Notes from the garden'})).toBeVisible();

    await page.goto(base + '/en/journal/unavailable/');
    await expect(
      page.getByRole('heading', {name: 'This story is temporarily unavailable'})
    ).toBeVisible();
    await expect(page.getByRole('button', {name: 'Try again'})).toBeVisible();
  } finally {
    await request.get(fixture + '/journal-mode');
  }
});
