import {expect, test} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

for (const lang of ['en', 'fa']) {
  for (const width of [390, 1280]) {
    for (const mode of ['demo', 'laravel']) {
      test(`homepage ${mode} ${lang} at ${width}px`, async ({page}, testInfo) => {
        await page.setViewportSize({width, height: 900});
        const port = mode === 'laravel' ? 3034 : lang === 'fa' ? 3040 : 3041;
        await page.goto(`http://127.0.0.1:${port}/${lang}/`);
        await expect(page.locator('html')).toHaveAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
        await expect(page.locator('#root')).not.toHaveAttribute('inert', '');
        const featured = page.locator('.vf-home-featured');
        await expect(featured).toBeVisible();
        await expect(page.locator('.vf-home-arrivals')).toBeVisible();
        await expect(page.locator('main h1')).toHaveCount(1);
        if (mode === 'laravel') {
          const links = featured.locator('a.ag-product__link');
          await expect(links).toHaveCount(2);
          expect(await links.first().getAttribute('href')).toContain('SOLD-OUT');
          expect(await links.last().getAttribute('href')).toContain('RICH');
          await expect(page.locator('.vf-home-weddings, .vf-home-categories')).toHaveCount(0);
          await expect(featured.locator('.ag-product__fav')).toHaveCount(0);
        } else {
          const wedding = page.locator('.vf-home-weddings a.ag-btn--primary');
          await expect(wedding).toBeVisible();
          const colors = await wedding.evaluate(link => {
            const sample = document.createElement('span');
            sample.style.color = 'var(--text-on-accent)';
            link.append(sample);
            const result = [getComputedStyle(link).color, getComputedStyle(sample).color];
            sample.remove();
            return result;
          });
          expect(colors[0]).toBe(colors[1]);
        }
        const output = 'e2e/test-results/home-parity';
        mkdirSync(output, {recursive: true});
        const path = join(output, `${mode}-${lang}-${width}.png`);
        await featured.screenshot({path, animations: 'disabled'});
        await testInfo.attach('homepage featured section', {path, contentType: 'image/png'});
      });
    }
  }
}

for (const port of [3036, 3043]) {
  test(`omits failed or empty curated sections for tenant on ${port}`, async ({page}) => {
    for (const lang of ['en', 'fa']) {
      await page.goto(`http://127.0.0.1:${port}/${lang}/`);
      await expect(page.locator('.vf-home-featured')).toHaveCount(0);
      await expect(page.locator('.vf-home-arrivals a.ag-product__link').first()).toHaveAttribute(
        'href',
        `/${lang}/product/RICH/`
      );
      await expect(page.locator('.vf-home-newsletter')).toHaveCount(0);
      await expect(page.locator('.vf-home-journal')).toHaveCount(0);
      await expect(page.locator('main')).not.toContainText('VF-4CJ6ZB');
    }
  });
}
