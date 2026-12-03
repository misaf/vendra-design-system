import {test, expect} from '@playwright/test';
import {openSite, scanAxe} from '../helpers.mjs';

test.use({hasTouch: true});

for (const lang of ['en', 'fa']) {
  test(`an empty saved list links back to shopping (${lang})`, async ({page}) => {
    await page.addInitScript(() => {
      sessionStorage.setItem('vendra-template:/', JSON.stringify({saved: [], bag: []}));
    });
    await openSite(page, 'saved', lang);
    const main = page.getByRole('main');
    const browse = main.locator('a[href$="/shop/"]');
    await expect(browse).toBeVisible();
    await expect(main.locator('.ag-product')).toHaveCount(0);
    await expect(
      main.getByRole('button', {name: lang === 'fa' ? 'بازگرداندن' : 'Undo'})
    ).toHaveCount(0);
    await browse.click();
    await expect(page.locator('.vf-shop-results')).toBeVisible();
  });

  test(`preview saved removal and Undo ignore repeated clicks (${lang})`, async ({page}) => {
    await page.goto(`/?page=saved&lang=${lang}`);
    await page.waitForFunction(
      () => window.__vfRuntime?.rendered && !document.getElementById('root')?.inert
    );
    const names = page.locator('main .ag-product__name');
    await expect(names).toHaveCount(3);
    const initial = await names.allTextContents();
    const favorite = id =>
      page.locator('main .vf-saved-card', {hasText: id}).locator('.ag-product__fav');
    await favorite(initial[0]).evaluate(button => {
      button.click();
      button.click();
    });
    await expect(names).toHaveText(initial.slice(1));
    await favorite(initial[1]).evaluate(button => {
      const previousUndo = document.getElementById('vf-saved-undo');
      button.click();
      previousUndo.click();
    });
    await expect(names).toHaveText(initial.slice(2));
    await page.locator('#vf-saved-undo').evaluate(button => {
      button.click();
      button.click();
    });
    await expect(names).toHaveText(initial.slice(1));
    await expect(page.locator('#vf-saved-undo')).toHaveCount(0);
  });

  test(`saved Undo preserves intervening session changes (${lang})`, async ({page}) => {
    await openSite(page, 'saved', lang);
    const names = page.locator('main .ag-product__name');
    const original = await names.allTextContents();
    const [removed] = original;
    const added = 'VF-3HX9TP';
    const remove = id =>
      page.locator('main .vf-saved-card', {hasText: id}).locator('.ag-product__fav').click();
    const toggleSaved = id => page.evaluate(code => window.__vfSite.savedSync.toggle(code), id);
    const undo = page.locator('#vf-saved-undo');

    expect(original).not.toContain(added);
    await remove(removed);
    await toggleSaved(added);
    await expect(names).toHaveCount(original.length);
    await undo.click();
    await expect(names).toHaveCount(original.length + 1);
    expect(await names.allTextContents()).toEqual(expect.arrayContaining([...original, added]));

    await remove(removed);
    await toggleSaved(removed);
    await expect(names).toHaveCount(original.length + 1);
    await undo.click();
    await expect(names).toHaveCount(original.length + 1);
    expect(await names.allTextContents()).toEqual(expect.arrayContaining([...original, added]));
  });

  test(`saved removal can be undone without reverting other removals (${lang})`, async ({
    page
  }, info) => {
    const fa = lang === 'fa';
    await openSite(page, 'saved', lang);
    const cards = page.locator('main .ag-product');
    const names = page.locator('main .ag-product__name');
    const initial = await names.allTextContents();
    const remove = () =>
      cards
        .first()
        .getByRole('button', {name: fa ? 'حذف از ذخیره‌ها' : 'Remove from saved', exact: true})
        .click();
    const undo = page.getByRole('button', {name: fa ? 'بازگردانی' : 'Undo', exact: true});
    await remove();
    await expect(cards).toHaveCount(2);
    await expect(undo).toBeFocused();
    await expect(page.locator('.vf-saved-undo')).toContainText(initial[0]);
    expect((await undo.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await page.screenshot({path: `/tmp/vendra-saved-undo-${lang}-${info.project.name}.png`});
    await undo.press('Enter');
    await expect(names).toHaveText(initial);
    await expect(cards.first().locator('.ag-product__fav')).toBeFocused();
    await expect(undo).toHaveCount(0);
    await page.reload();
    await expect(names).toHaveText(initial);
    await remove();
    await remove();
    await undo.press('Enter');
    await expect(names).toHaveText(initial.slice(1));
    await expect(cards.first().locator('.ag-product__fav')).toBeFocused();
    await remove();
    await remove();
    await expect(cards).toHaveCount(0);
    await expect(page.locator('.vf-saved-empty')).toBeVisible();
    await expect(undo).toBeFocused();
    await page.screenshot({path: `/tmp/vendra-saved-empty-undo-${lang}-${info.project.name}.png`});
    expect(await scanAxe(page)).toEqual([]);
    await undo.press('Enter');
    await expect(names).toHaveText(initial.slice(-1));
    await expect(cards.first().locator('.ag-product__fav')).toBeFocused();
    await expect(page.locator('.vf-saved-empty')).toHaveCount(0);
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await scanAxe(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await page.reload();
    await expect(names).toHaveText(initial.slice(-1));
  });
}
