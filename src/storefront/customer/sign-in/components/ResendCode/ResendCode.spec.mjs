import {test, expect} from '@playwright/test';
import {
  expectStorefrontAccessible,
  openStorefrontComponent
} from '../../../../../../e2e/component-test.mjs';

test('waits, then offers a new code and starts the wait again', async ({page}) => {
  await page.clock.install();
  await openStorefrontComponent(page, 'ResendCode');
  await expect(page.locator('.ag-resend__wait')).toHaveText('You can ask for a new code in 1:30.');
  await expect(page.locator('.ag-resend').getByRole('button')).toHaveCount(0);
  await page.clock.runFor(31_000);
  await expect(page.locator('.ag-resend__wait')).toHaveText('You can ask for a new code in 0:59.');
  await page.clock.runFor(60_000);
  // Once, politely: the time left is not announced every second.
  await expect(page.locator('.ag-resend').getByRole('status')).toHaveText(
    'You can ask for a new code now.'
  );
  await page.getByRole('button', {name: 'Send a new code'}).click();
  await expect(page.locator('output[data-test=sent]')).toHaveText('1');
  await expect(page.locator('output[data-test=events]')).toHaveText(
    JSON.stringify([{event: 'code_resent'}])
  );
  await expect(page.locator('.ag-resend__wait')).toHaveText('You can ask for a new code in 1:30.');
  await expect(page.locator('.ag-resend').getByRole('status')).toHaveText('');
});

test('keeps time while the tab is in the background', async ({page}) => {
  await page.clock.install();
  await openStorefrontComponent(page, 'ResendCode');
  await expect(page.locator('.ag-resend__wait')).toBeVisible();
  // No timer fires (as in a throttled background tab) while two minutes pass on the clock.
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 1000);
  await page.clock.setSystemTime(now + 120_000);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByRole('button', {name: 'Send a new code'})).toBeVisible();
});

test('counts in Persian digits under fa', async ({page}) => {
  await page.clock.install();
  await openStorefrontComponent(page, 'ResendCode', 'fa');
  await expect(page.locator('.ag-resend__wait')).toHaveText(
    'تا ⁦۱:۳۰⁩ دیگر می‌توانید کد تازه بخواهید.'
  );
  await page.clock.runFor(91_000);
  await expect(page.getByRole('button', {name: 'ارسال کد تازه'})).toBeVisible();
});

test('passes axe in English and Persian', async ({page}) => {
  await expectStorefrontAccessible(page, 'ResendCode');
});

for (const lang of ['en', 'fa']) {
  test(`${lang}: ref, overrides, reset, remount and resend analytics`, async ({page}) => {
    await page.clock.install();
    await openStorefrontComponent(page, 'ResendCode', lang);
    const root = page.locator('[data-test="resend-root"]');
    const wait = root.locator('.ag-resend__wait');
    const eventOutput = page.locator('[data-test="events"]');
    await expect(root).toHaveAttribute('id', 'resend-example');
    await expect(root).toHaveCSS('gap', '16px');
    await expect(root).toHaveCSS('max-width', '420px');
    await page.getByRole('button', {name: 'Read resend ref'}).click();
    await expect(page.locator('[data-test="ref"]')).toHaveText('resend-example');
    await page.clock.runFor(15_000);
    await page.getByRole('button', {name: 'Use thirty seconds'}).click();
    await expect(wait).toContainText(lang === 'fa' ? '۰:۳۰' : '0:30');
    await expect(root.getByRole('status')).toHaveText('');
    await expect(eventOutput).toHaveText('[]');
    await page.clock.runFor(31_000);
    const resend = root.getByRole('button', {
      name: lang === 'fa' ? 'ارسال کد تازه' : 'Send a new code'
    });
    await resend.focus();
    await page.keyboard.press('Enter');
    await expect(eventOutput).toHaveText(JSON.stringify([{event: 'code_resent'}]));
    await expect(page.locator('[data-test="sent"]')).toHaveText('1');
    await expect(wait).toContainText(lang === 'fa' ? '۰:۳۰' : '0:30');
    await page.getByRole('button', {name: 'Unmount countdown'}).click();
    await expect(root).toHaveCount(0);
    await page.getByRole('button', {name: 'Read resend ref'}).click();
    await expect(page.locator('[data-test="ref"]')).toHaveText('');
    await page.clock.runFor(90_000);
    await expect(eventOutput).toHaveText(JSON.stringify([{event: 'code_resent'}]));
    await page.getByRole('button', {name: 'Mount countdown'}).click();
    await expect(wait).toContainText(lang === 'fa' ? '۰:۳۰' : '0:30');
    await expect(root.getByRole('button')).toHaveCount(0);
    await page.clock.runFor(31_000);
    await resend.click();
    await expect(eventOutput).toHaveText(
      JSON.stringify([{event: 'code_resent'}, {event: 'code_resent'}])
    );
    await expect(page.locator('[data-test="sent"]')).toHaveText('2');
  });
}
