import {expect, test} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

const output = 'e2e/test-results/content-parity';
for (const lang of ['en', 'fa']) {
  for (const width of [390, 1280]) {
    for (const mode of ['demo', 'laravel']) {
      test(`shared content ${mode} ${lang} ${width}px`, async ({page}, testInfo) => {
        if (mode === 'demo')
          await page.addInitScript(() => localStorage.setItem('vf-consent', 'essential'));
        await page.setViewportSize({width, height: 900});
        const port = mode === 'demo' ? (lang === 'fa' ? 3040 : 3041) : lang === 'fa' ? 3039 : 3038;
        const origin = `http://127.0.0.1:${port}/${lang}/`;
        const paths = ['journal/', 'faq/', 'contact/', 'policy/privacy/', 'weddings/'];
        for (const path of paths) {
          const response = await page.goto(origin + path);
          expect(response.status()).toBe(200);
          const main = page.getByRole('main');
          await expect(page.locator('html')).toHaveAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
          await expect(page.locator('#root')).not.toHaveAttribute('inert', '');
          await expect(main.getByRole('heading', {level: 1})).toBeVisible();
          if (path === 'journal/') {
            await expect(main.locator('article').first()).toBeVisible();
            if (mode === 'laravel') {
              await expect(main.getByRole('heading', {level: 1})).not.toContainText('وندرا');
              await expect(
                main.getByText(lang === 'en' ? 'Notes from the garden' : 'یادداشت‌هایی از باغ', {
                  exact: true
                })
              ).toBeVisible();
            }
          }
          if (path === 'faq/')
            await expect(main.getByRole('heading', {level: 3}).first()).toBeVisible();
          if (path === 'contact/') await expect(main.getByRole('textbox').first()).toBeVisible();
          if (path === 'weddings/' || path.startsWith('policy/')) {
            if (mode === 'laravel') {
              await expect(main.getByRole('heading', {level: 1})).toHaveText(
                lang === 'en'
                  ? 'This feature is currently unavailable.'
                  : 'این قابلیت در حال حاضر در دسترس نیست.'
              );
              await expect(main.getByRole('textbox')).toHaveCount(0);
              await expect(page.locator('footer a[href*="/policy/"]')).toHaveCount(0);
            } else if (path === 'weddings/')
              await expect(main.getByRole('textbox').first()).toBeVisible();
            else await expect(main.getByRole('navigation').first()).toBeVisible();
          }
          mkdirSync(output, {recursive: true});
          const file = join(output, `${mode}-${lang}-${width}-${path.replaceAll('/', '-')}.png`);
          await page.screenshot({path: file, animations: 'disabled'});
          await testInfo.attach(path, {path: file, contentType: 'image/png'});
        }
        if (mode === 'laravel')
          for (const doc of ['shipping', 'returns', 'terms', 'accessibility']) {
            await page.goto(origin + 'policy/' + doc + '/');
            await expect(page.getByRole('main').getByRole('heading', {level: 1})).toHaveText(
              lang === 'en'
                ? 'This feature is currently unavailable.'
                : 'این قابلیت در حال حاضر در دسترس نیست.'
            );
          }
      });
    }
  }
}
