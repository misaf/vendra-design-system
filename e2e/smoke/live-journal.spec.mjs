import {expect, test} from '@playwright/test';

const fixture = 'http://127.0.0.1:3035';
const base = process.env.VF_BASE_PATH || '';
const persianPost = base + '/fa/journal/' + encodeURIComponent('یادداشت‌های-باغ') + '/';
const preview = page =>
  page.getByRole('main').locator('section[aria-labelledby="vf-home-journal-title"]');

test('shows at most three localized Journal previews in listing order on both homepages', async ({
  page
}) => {
  for (const {lang, titles, excerpt, category, href, read} of [
    {
      lang: 'en',
      titles: ['Notes from the garden', 'An English-only article', 'Seedlings'],
      excerpt: 'Fresh notes from our tenant garden.',
      category: 'Gardening',
      href: base + '/en/journal/garden-notes/',
      read: 'Read the journal'
    },
    {
      lang: 'fa',
      titles: ['یادداشت‌هایی از باغ', 'نهال‌ها', 'گل‌های بهاری'],
      excerpt: 'یادداشت‌های تازه از باغ فروشگاه.',
      category: 'باغبانی',
      href: persianPost,
      read: 'خواندن دفترچه'
    }
  ]) {
    await page.goto(base + '/' + lang + '/');
    const section = preview(page);
    await expect(section.getByRole('heading', {level: 3})).toHaveText(titles);
    await expect(section.getByRole('link', {name: titles[0]})).toHaveAttribute('href', href);
    await expect(section.getByText(excerpt)).toBeVisible();
    await expect(section.getByText(category, {exact: false}).first()).toBeVisible();
    const cover = section.locator('img[src*="/api/storefront-media/"][src*="record=21"]');
    await cover.scrollIntoViewIfNeeded();
    await expect.poll(() => cover.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    const journal = section.getByRole('link', {name: read});
    await expect(journal).toHaveAttribute('href', base + '/' + lang + '/journal/');
    await journal.click();
    const listing = page.getByRole('main').locator('article h3');
    await expect(listing).toHaveText(
      lang === 'en' ? [...titles, 'Spring flowers'] : [...titles, 'مسیرهای باغ']
    );
    if (lang === 'en') {
      await page.getByRole('link', {name: 'Page 2', exact: true}).click();
      await expect(listing).toHaveText(['Garden paths']);
    }
  }
});

test('uses the configured Journal tenant and route locale even with different visitor headers', async ({
  request
}) => {
  const response = await request.get(base + '/en/', {
    headers: {Origin: 'https://rosehouse.example.test', 'Accept-Language': 'fa'}
  });
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('Notes from the garden');
  expect(html).not.toContain('Rose House journal');
  expect(html).not.toContain('یادداشت‌هایی از باغ');
});

test('skips the Journal API and section when the live Journal is disabled', async ({
  page,
  request
}) => {
  const counter = fixture + '/other-tenant-journal-reads';
  const before = await (await request.get(counter)).text();
  const response = await page.goto('http://127.0.0.1:3036' + base + '/en/');
  expect(response.status()).toBe(200);
  await expect(page.getByRole('main').getByRole('heading', {level: 1})).toBeVisible();
  await expect(preview(page)).toHaveCount(0);
  expect(await (await request.get(counter)).text()).toBe(before);
});

test('keeps the catalog homepage available when the Journal is empty or unavailable', async ({
  page,
  request
}) => {
  try {
    for (const mode of ['empty', 'unavailable']) {
      await request.get(fixture + '/journal-mode?mode=' + mode);
      for (const lang of ['en', 'fa']) {
        const response = await page.goto(base + '/' + lang + '/');
        expect(response.status()).toBe(200);
        const main = page.getByRole('main');
        await expect(main.getByRole('heading', {level: 1})).toBeVisible();
        await expect(
          main.getByRole('link', {name: lang === 'en' ? 'Garden roses' : 'رزهای باغی'}).first()
        ).toBeVisible();
        await expect(preview(page)).toHaveCount(0);
      }
    }
  } finally {
    await request.get(fixture + '/journal-mode');
  }
});

test('browses published tenant articles and switches to the localized article slug', async ({
  page
}) => {
  await page.goto(base + '/en/');
  const journal = page.locator('header').getByRole('link', {name: 'Journal', exact: true});
  await expect(journal).toHaveAttribute('href', base + '/en/journal/');
  await expect(page.locator('main a[href*="/journal/morning-at-the-studio/"]')).toHaveCount(0);
  await journal.press('Enter');
  const main = page.getByRole('main');
  await expect(main.getByText('Fresh notes from our tenant garden.')).toBeVisible();
  await expect(main.getByText('Unpublished article')).toHaveCount(0);
  const listingCover = main.locator('article img[src*="/api/storefront-media/"][src*="record=21"]');
  await expect.poll(() => listingCover.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await main.getByRole('link', {name: 'Notes from the garden'}).click();
  await expect(page).toHaveURL(/\/en\/journal\/garden-notes\/$/);
  await expect(main.getByRole('heading', {name: 'Notes from the garden'})).toBeVisible();
  await expect(main.getByRole('heading', {name: 'Choosing a vase'})).toBeVisible();
  await expect(main.getByRole('link', {name: 'Contact the shop', exact: true})).toHaveAttribute(
    'href',
    '/en/contact/'
  );
  await expect(main.getByText('unsafe link')).toBeVisible();
  await expect(main.locator('a[href^="javascript:"]')).toHaveCount(0);
  await expect(main.locator('.vf-post-eyebrow')).toContainText('Sep 28, 2026');
  await expect(main.locator('ol li')).toHaveText('Rinse the vase.');
  await expect(main.locator('blockquote')).toHaveText('Change the water daily. Contact us');
  await expect(main.locator('blockquote').getByRole('link', {name: 'Contact us'})).toHaveAttribute(
    'href',
    '/en/contact/'
  );
  const cover = main.getByRole('img', {name: 'Garden roses cover'});
  await expect(cover).toHaveAttribute(
    'src',
    base + '/api/storefront-media/?owner=article&record=21&media=61'
  );
  const inline = main.getByRole('img', {name: 'Roses in the article'});
  await inline.scrollIntoViewIfNeeded();
  await expect.poll(() => inline.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await expect(main.getByRole('img', {name: 'Unattached image'})).toHaveCount(0);
  expect(await page.content()).not.toContain('private-admin.invalid');

  await page.locator('header').getByRole('button', {name: 'فا', exact: true}).click();
  await expect(page).toHaveURL(persianPost);
  await expect(main.getByRole('heading', {name: 'یادداشت‌هایی از باغ'})).toBeVisible();
  await expect(main.getByRole('link', {name: 'تماس با فروشگاه', exact: true})).toHaveAttribute(
    'href',
    '/fa/contact/'
  );
  await expect(main.locator('.vf-post-eyebrow')).toContainText('۱۴۰۵');
  await expect(main.getByText('یادداشت‌های تازه از باغ فروشگاه.')).toBeVisible();
  await expect(main.getByRole('img', {name: 'تصویر رزهای باغ'})).toBeVisible();
  const persianInline = main.getByRole('img', {name: 'رزهای داخل مقاله'});
  await persianInline.scrollIntoViewIfNeeded();
  await expect.poll(() => persianInline.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  expect(await page.content()).not.toContain('private-admin.invalid');
  await main.getByRole('link', {name: 'دفترچه', exact: true}).click();
  await expect(main.getByRole('link', {name: 'یادداشت‌هایی از باغ'})).toHaveAttribute(
    'href',
    persianPost
  );
  await expect.poll(() => listingCover.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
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
  for (const path of [
    '/en/journal/unpublished/',
    '/fa/journal/' + encodeURIComponent('منتشرنشده') + '/',
    '/en/journal/missing/',
    '/en/journal/morning-at-the-studio/'
  ]) {
    const response = await page.goto(base + path);
    expect(response.status()).toBe(404);
    await expect(page.getByRole('main').getByRole('heading', {level: 1})).toBeVisible();
    await expect(page.getByText(/Unpublished article|مطلب منتشرنشده/)).toHaveCount(0);
  }
});

test('rejects direct media requests for unpublished and unrelated assets', async ({request}) => {
  for (const [owner, record, media] of [
    ['article', '22', '61'],
    ['article', '21', '63'],
    ['category', '44', '62'],
    ['product', '71', '64'],
    ['product', '880', '63']
  ]) {
    const query = new URLSearchParams({owner, record, media});
    const result = await request.get(base + '/api/storefront-media/?' + query);
    expect(result.status()).toBe(404);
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
