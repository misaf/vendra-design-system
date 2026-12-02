// Keep the established locale separators in article metadata and related-story cards.
import {test, expect} from '@playwright/test';
import {VF_POSTS} from '../../src/storefront/content/journal-content.js';
import {openSite, siteUrl} from '../helpers.mjs';

const articles = [
  {
    id: 'morning-at-the-studio',
    en: '4 min read · 24 Sep 2026',
    fa: '4 دقیقه مطالعه، ۲ مهر ۱۴۰۵',
    relatedEn: ['Seasonal · 5 min read', 'Occasions · 3 min read', 'Flower care · 4 min read'],
    relatedFa: ['فصلی، ۵ دقیقه مطالعه', 'مناسبت‌ها، 3 دقیقه مطالعه', 'نگهداری، 4 دقیقه مطالعه']
  },
  {
    id: 'autumn',
    en: '5 min read · 28 Sep 2026',
    fa: '۵ دقیقه مطالعه، ۶ مهر ۱۴۰۵',
    relatedEn: ['Studio life · 4 min read', 'Occasions · 3 min read', 'Flower care · 4 min read'],
    relatedFa: ['پشت صحنه، 4 دقیقه مطالعه', 'مناسبت‌ها، 3 دقیقه مطالعه', 'نگهداری، 4 دقیقه مطالعه']
  }
];

for (const lang of ['en', 'fa']) {
  test(`article sharing uses the live URL and reports clipboard outcomes (${lang})`, async ({
    page
  }) => {
    const labels = {
      en: {copy: 'Copy link', copied: 'Link copied', failed: 'Couldn’t copy link'},
      fa: {copy: 'کپی پیوند', copied: 'پیوند کپی شد', failed: 'پیوند کپی نشد'}
    }[lang];
    const start = new Date('2026-10-05T09:00:00+03:30');
    await page.clock.install({time: start});
    await page.addInitScript(() => {
      window.articleClipboard = {writes: [], reject: false};
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          async writeText(url) {
            if (window.articleClipboard.reject) throw new Error('Clipboard unavailable');
            window.articleClipboard.writes.push(url);
          }
        }
      });
    });
    await openSite(page, 'post', lang, {post: 'autumn'});
    await page.clock.pauseAt(new Date(start.getTime() + 60_000));
    const articleUrl = page.url();
    await expect(page.locator('main').getByRole('link', {name: 'WhatsApp'})).toHaveAttribute(
      'href',
      'https://wa.me/?text=' + encodeURIComponent(articleUrl)
    );

    const button = name => page.getByRole('button', {name, exact: true});
    await button(labels.copy).click();
    await expect(button(labels.copied)).toBeVisible();
    expect(await page.evaluate(() => window.articleClipboard.writes)).toEqual([articleUrl]);
    await page.clock.runFor(1600);
    await expect(button(labels.copy)).toBeVisible();

    await page.evaluate(() => (window.articleClipboard.reject = true));
    await button(labels.copy).click();
    await expect(button(labels.failed)).toBeVisible();
    await page.clock.runFor(1600);
    await expect(button(labels.copy)).toBeVisible();
  });

  for (const post of VF_POSTS) {
    test(`journal renders ${post.id} (${lang})`, async ({page}) => {
      await openSite(page, 'post', lang, {post: post.id});
      const article = page
        .getByRole('article')
        .filter({has: page.getByRole('heading', {level: 1})});
      await expect(article.getByRole('heading', {level: 1})).toHaveText(post[lang][0]);

      const metadata = articles.find(item => item.id === post.id);
      if (metadata) {
        await expect(page.locator('.vf-post-eyebrow')).toHaveText(metadata[lang]);
        await expect(page.locator('.vf-post-related .ag-blog__meta')).toHaveText(
          lang === 'fa' ? metadata.relatedFa : metadata.relatedEn
        );
      }

      if (post.id === 'morning-at-the-studio') {
        const caption =
          lang === 'fa'
            ? 'روزهایی که هوا ملایم است، میز کار را به حیاط می‌بریم.'
            : 'On mild days we take the workbench outside into the courtyard.';
        const tip =
          lang === 'fa'
            ? 'سفارش همان‌روز برای مرکز کرج تا ساعت ۱۸ ثبت می‌شود'
            : 'Same-day orders close at 18:00 for central Karaj';
        await expect(article.getByRole('img', {name: caption, exact: true})).toBeVisible();
        await expect(article.getByRole('listitem').filter({hasText: tip})).toBeVisible();
      }
    });
  }
}

test('an unknown journal article returns the storefront 404', async ({page}) => {
  const response = await page.goto(siteUrl('post', 'en', {post: 'missing'}));
  expect(response.status()).toBe(404);
  await expect(page.getByRole('heading', {level: 1})).toHaveText(/^This page has\s*wilted\.$/);
  await expect(page.locator('.vf-post-article')).toHaveCount(0);
});

// A retired article's address opens the post that replaced it and writes that address back (#197).
for (const [old, next, title] of [
  ['care', 'bouquet-last-longer', 'Five small habits that make a bouquet last a week'],
  ['bridal', 'bridal-bouquet-guide', 'Choosing a bridal bouquet that feels like you'],
  ['orchids', 'orchid-care', 'Orchid care: water less than you think']
])
  test(`retired post ${old} opens ${next}`, async ({page}) => {
    await openSite(page, 'post', 'en', {post: old});
    await expect(page).toHaveURL(new RegExp(`/journal/${next}/`));
    await expect(page.getByRole('heading', {level: 1})).toHaveText(title);
    await expect(page.getByText('By October the growers')).toHaveCount(0);
  });
