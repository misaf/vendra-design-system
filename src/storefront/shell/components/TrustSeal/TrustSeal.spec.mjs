import {test, expect} from '@playwright/test';
import {
  expectStorefrontAccessible,
  openStorefrontComponent
} from '../../../../../e2e/component-test.mjs';

test('keeps the referrer the issuer checks, and names itself when the image fails', async ({
  page
}) => {
  await openStorefrontComponent(page, 'TrustSeal');
  const enamad = page.getByRole('link', {name: 'eNamad trust seal'});
  await expect(enamad).toHaveAttribute('referrerpolicy', 'origin');
  await expect(enamad).toHaveAttribute('rel', 'noopener');
  await expect(enamad).toHaveAttribute('target', '_blank');
  // /missing-seal.png fails to load, so the name shows in its place.
  await expect(enamad).toHaveText('eNamad trust seal');
  await expect(enamad.locator('img')).toHaveCount(0);
  await expect(page.getByRole('link', {name: 'Samandehi registration'})).toHaveAttribute(
    'href',
    'https://samandehi.ir/'
  );
});

test('a loaded image keeps the referrer too and carries the name as its alt', async ({page}) => {
  await openStorefrontComponent(page, 'TrustSeal');
  const image = page.getByRole('link', {name: 'Our eNamad seal'}).locator('img');
  await expect(image).toHaveAttribute('alt', 'Our eNamad seal');
  await expect(image).toHaveAttribute('referrerpolicy', 'origin');
});

test('names follow the page language', async ({page}) => {
  await openStorefrontComponent(page, 'TrustSeal', 'fa');
  await expect(page.getByRole('link', {name: 'نشان ساماندهی'})).toBeVisible();
  await expect(page.getByRole('link', {name: 'نماد اعتماد الکترونیکی'})).toBeVisible();
});

test('passes axe in English and Persian', async ({page}) => {
  await expectStorefrontAccessible(page, 'TrustSeal');
});

test('unknown kinds keep their names and a changed image recovers after failure', async ({
  page
}) => {
  await page.route('**/missing-retry.png', route => route.abort());
  await openStorefrontComponent(page, 'TrustSeal');
  const seal = page.getByRole('link', {name: 'merchant'});
  await expect(seal).toHaveText('merchant');
  await expect(seal).toHaveAttribute('href', 'https://issuer.example/verify?id=123&Code=a%2Bb');
  await expect(page.getByRole('link', {name: 'constructor'})).toBeVisible();
  await page.getByRole('button', {name: 'Retry image'}).click();
  const image = seal.locator('img');
  await expect(image).toHaveAttribute('src', '/assets/placeholder.svg?retry=1');
  await expect
    .poll(() => image.evaluate(node => node.complete && node.naturalWidth > 0))
    .toBe(true);
  await expect(image).toHaveAttribute('referrerpolicy', 'origin');
  await expect(image).toHaveAttribute('alt', 'merchant');
  await seal.focus();
  await expect(seal).toBeFocused();
});
