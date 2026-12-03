import {test, expect} from '@playwright/test';
import {openSite, choiceTile, scanAxe} from '../helpers.mjs';

function amount(text) {
  return Number(text.replace(/[۰-۹]/g, digit => '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)).replace(/\D/g, ''));
}

for (const lang of ['en', 'fa']) {
  test(`home, shop, and product use the same localized catalog price (${lang})`, async ({page}) => {
    const code = 'VF-8RD5WN';
    const card = page.locator('main .ag-product').filter({
      has: page.locator('.ag-product__name').filter({hasText: code})
    });
    await openSite(page, 'home', lang);
    const price = await card.first().locator('.ag-price__now').textContent();
    expect(price).toMatch(lang === 'fa' ? /[۰-۹]+٬[۰-۹]+.*تومان/ : /\d+,\d+.*Toman/);
    await openSite(page, 'shop', lang);
    await expect(card.locator('.ag-price__now')).toHaveText(price);
    await openSite(page, 'product', lang, {id: code});
    await expect(page.locator('.vf-product-price .ag-price__now')).toHaveText(price);
  });

  test(`demo catalog listings agree with every product’s starting price (${lang})`, async ({
    page
  }) => {
    await openSite(page, 'shop', lang, {page: '2'});
    const cards = page.locator('main .ag-product');
    const prices = new Map([
      ['VF-7K2M4Q', 4100000],
      ['VF-3HX9TP', 2800000],
      ['VF-8RD5WN', 3400000],
      ['VF-4CJ6ZB', 5200000],
      ['VF-9FA2KE', 2200000]
    ]);
    await expect(cards).toHaveCount(6);
    for (const [code, price] of prices) {
      const card = cards.filter({has: page.locator('.ag-product__name').filter({hasText: code})});
      expect(amount(await card.locator('.ag-price__now').textContent())).toBe(price);
    }
    for (const [id, price] of prices) {
      await openSite(page, 'product', lang, {id});
      await expect(page.getByRole('heading', {level: 1})).toHaveText(id);
      expect(amount(await page.locator('.vf-product-price .ag-price__now').textContent())).toBe(
        price
      );
      const care = await page
        .getByRole('region', {name: lang === 'fa' ? 'نگهداری' : 'Care', exact: true})
        .textContent();
      const description = await page.locator('.vf-product-description').textContent();
      expect(care.trim()).not.toBe('');
      expect(care.trim()).not.toBe(description.trim());
    }
  });

  test(`product price stays distinct from the configured total (${lang})`, async ({page}, info) => {
    const fa = lang === 'fa';
    await openSite(page, 'product', lang, {date: '2026-10-21'});
    const historyLength = await page.evaluate(() => history.length);
    const unit = page.locator('.vf-product-price .ag-price__now');
    const total = page.locator(
      info.project.name === 'mobile' ? '.vf-product-mobile-total' : '.vf-product-selection-total'
    );
    const expectAmounts = async (each, all) => {
      await expect.poll(async () => amount(await unit.textContent())).toBe(each);
      await expect
        .poll(async () => amount(await total.locator('.ag-price__now').textContent()))
        .toBe(all);
    };
    await expect(page.locator('.vf-product-unit-label')).toHaveText(
      fa ? 'هر عدد، بدون اقلام اضافه' : 'Per item, before extras'
    );
    await expectAmounts(4100000, 4100000);
    await choiceTile(page.locator('.vf-product-sizes'), fa ? /^کلاسیک/ : /^Classic/).click();
    await expectAmounts(4900000, 4900000);
    const card = page.getByRole('checkbox', {name: fa ? /کارت دست/ : /Handwritten card/});
    const vase = page.getByRole('checkbox', {name: fa ? /گلدان شیشه/ : /Glass vase/});
    await page.locator('label.ag-check').filter({has: card}).click();
    await expectAmounts(4900000, 5050000);
    await page.locator('label.ag-check').filter({has: vase}).click();
    await expectAmounts(4900000, 5700000);
    await page.getByRole('button', {name: fa ? 'بیشتر' : 'More', exact: true}).click();
    await expectAmounts(4900000, 11400000);
    const params = await page.evaluate(() =>
      Object.fromEntries(new URLSearchParams(location.search))
    );
    expect(params).toMatchObject({
      date: '2026-10-21',
      size: 'classic',
      addons: 'card,vase',
      qty: '2'
    });
    expect(await page.evaluate(() => history.length)).toBe(historyLength);
    await page.reload();
    await expectAmounts(4900000, 11400000);
    await expect(card).toBeChecked();
    await expect(vase).toBeChecked();
    await page.evaluate(() => {
      const url = new URL(location.href);
      url.searchParams.set('size', 'generous');
      url.searchParams.delete('addons');
      history.pushState(null, '', url);
    });
    await expectAmounts(6000000, 12000000);
    await expect(card).not.toBeChecked();
    await expect(vase).not.toBeChecked();
    await page.evaluate(() => history.pushState(null, '', location.pathname));
    await expectAmounts(4100000, 4100000);
    await expect(card).not.toBeChecked();
    await expect(vase).not.toBeChecked();
    await page.goBack();
    await expectAmounts(6000000, 12000000);
    await page.goBack();
    await expectAmounts(4900000, 11400000);
    await expect(card).toBeChecked();
    await expect(vase).toBeChecked();
    await expect(total).toContainText(fa ? 'جمع ۲ عدد' : 'Total · 2 items');
    await expect(page.locator('.vf-product-total-hint')).toHaveText(
      fa
        ? 'با اقلام اضافه انتخاب‌شده. هزینه ارسال هنگام ثبت سفارش محاسبه می‌شود.'
        : 'Selected extras included. Delivery calculated at checkout.'
    );
    await page.locator('label.ag-check').filter({has: card}).click();
    await page.locator('label.ag-check').filter({has: vase}).click();
    await expectAmounts(4900000, 9800000);
    await page.locator('label.ag-check').filter({has: card}).click();
    await expectAmounts(4900000, 10100000);
    const add = page.getByRole('button', {
      name: fa ? 'افزودن به سبد' : 'Add to bag',
      exact: true
    });
    await add.click();
    const confirmation = page.getByRole('dialog', {
      name: fa ? 'به سبد شما اضافه شد' : 'Added to your bag'
    });
    await expect(confirmation).toBeVisible();
    await expect(confirmation.locator('.ag-osum__name')).toHaveText('VF-7K2M4Q');
    expect(amount(await confirmation.locator('.ag-osum__total').textContent())).toBe(10100000);
    expect(await scanAxe(page)).toEqual([]);
    if (info.project.name === 'mobile') {
      const originalViewport = page.viewportSize();
      for (const width of [320, 390]) {
        await page.setViewportSize({...originalViewport, width});
        await page.evaluate(() => document.fonts.ready.then(() => {}));
        const row = confirmation.locator('.ag-osum__line');
        const layout = await row.evaluate(el => {
          const name = el.querySelector('.ag-osum__name');
          const price = el.querySelector('.ag-osum__total').getBoundingClientRect();
          const row = el.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(name);
          const code = range.getBoundingClientRect();
          return {
            codeHeight: name.getBoundingClientRect().height,
            lineHeight: parseFloat(getComputedStyle(name).lineHeight),
            overlap:
              code.left < price.right &&
              code.right > price.left &&
              code.top < price.bottom &&
              code.bottom > price.top,
            insideRow:
              Math.min(code.left, price.left) >= row.left - 1 &&
              Math.max(code.right, price.right) <= row.right + 1
          };
        });
        expect(layout.codeHeight, `code height at ${width}px`).toBeCloseTo(layout.lineHeight, 0);
        expect(layout.overlap, `price overlap at ${width}px`).toBe(false);
        expect(layout.insideRow, `code and price fit at ${width}px`).toBe(true);
      }
      await page.setViewportSize(originalViewport);
    }

    await page.evaluate(() => {
      const url = new URL(location.href);
      url.searchParams.set('size', 'generous');
      history.pushState(null, '', url);
    });
    await expectAmounts(6000000, 12300000);
    await expect(confirmation).toHaveCount(0);
    await page.goBack();
    await expectAmounts(4900000, 10100000);
    await expect(confirmation).toHaveCount(0);

    await openSite(page, 'product', lang, {id: 'VF-8RD5WN'});
    await expect(page.locator('.vf-product-unit-label')).toHaveText(
      fa ? 'هر عدد، بدون اقلام اضافه' : 'Per item, before extras'
    );
    await expect(vase).toHaveCount(0);
    await expectAmounts(3400000, 3400000);
    await expect(page.locator('.vf-product-total-hint')).toHaveText(
      fa ? 'هزینه ارسال هنگام ثبت سفارش محاسبه می‌شود.' : 'Delivery calculated at checkout.'
    );

    await openSite(page, 'product', lang, {id: 'VF-9FA2KE', qty: 99});
    await expect(total).toContainText(fa ? 'جمع ۲ عدد' : 'Total · 2 items');
    await expect(
      page.getByRole('button', {name: fa ? 'بیشتر' : 'More', exact: true})
    ).toBeDisabled();
  });
}

test('the standalone product preview keeps its URL choices and saves locally', async ({page}) => {
  await page.goto('/?page=product&lang=en');
  const unit = page.locator('.vf-product-price .ag-price__now');
  await expect.poll(async () => amount(await unit.textContent())).toBe(4100000);

  const save = page.getByRole('button', {name: 'Save this design'});
  await expect(save).toHaveAttribute('aria-pressed', 'false');
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');

  await choiceTile(page.locator('.vf-product-sizes'), /^Classic/).click();
  await expect.poll(async () => amount(await unit.textContent())).toBe(4900000);
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'false');
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', {name: 'More', exact: true}).click();
  const params = new URL(page.url()).searchParams;
  expect(params.get('page')).toBe('product');
  expect(params.get('size')).toBe('classic');
  expect(params.get('qty')).toBe('2');
  await page.reload();
  await expect.poll(async () => amount(await unit.textContent())).toBe(4900000);
  await expect(page.locator('.vf-product-selection-total')).toContainText('Total · 2 items');
  await expect(save).toHaveAttribute('aria-pressed', 'false');
});
