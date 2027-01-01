import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('a named region; the close button dismisses it', async ({page}) => {
  await openComponent(page, 'AnnouncementBar');
  const bar = page.getByRole('region', {name: 'Announcement'});
  await expect(bar).toContainText('Free delivery in Karaj');
  await bar.getByRole('button', {name: 'Dismiss'}).click();
  await expect(bar).toHaveCount(0);
  await expect(page.getByRole('region', {name: 'Opening hours'}).getByRole('button')).toHaveCount(
    0
  );
});

test('the close button is named in the page language', async ({page}) => {
  await openComponent(page, 'AnnouncementBar', 'fa');
  await expect(page.getByRole('button', {name: 'بستن'})).toBeVisible();
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'AnnouncementBar');
});

for (const lang of ['en', 'fa']) {
  test(`named region and logical-end keyboard dismissal (${lang})`, async ({page}) => {
    await page.setViewportSize({width: 320, height: 720});
    await openComponent(page, 'AnnouncementBar', lang);
    const bar = page.getByRole('region', {name: 'Announcement'});
    const close = bar.getByRole('button');
    const bounds = await bar.boundingBox();
    const button = await close.boundingBox();
    expect(
      Math.abs(
        lang === 'fa' ? button.x - bounds.x : bounds.x + bounds.width - button.x - button.width
      )
    ).toBeLessThan(5);
    await close.focus();
    await page.keyboard.press('Enter');
    await expect(bar).toHaveCount(0);
    await expect(
      page.getByRole('region', {name: 'Override'}).getByRole('button', {name: 'Hide notice'})
    ).toBeVisible();
    await expect(page.getByRole('region', {name: 'Ignored'})).toHaveCount(0);
    await page.emulateMedia({media: 'print'});
    await expect(page.getByRole('region', {name: 'Opening hours'})).toBeHidden();
  });
}
