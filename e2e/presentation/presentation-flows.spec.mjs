import {test, expect} from '@playwright/test';
import {openSite} from '../helpers.mjs';

// Counter workflows remain available from the display-first presentation.
async function openCounter(page, lang) {
  await openSite(page, 'presentation', lang);
  await page.locator('.vf-display').press('Enter');
  await page
    .getByRole('button', {name: lang === 'fa' ? 'ابزار فروشنده' : 'Seller tools', exact: true})
    .click();
  await page
    .getByRole('button', {name: lang === 'fa' ? 'مرور طرح‌ها' : 'Browse designs', exact: true})
    .click();
}

test('presentation search reports settled typing and cancels pending searches', async ({page}) => {
  const start = new Date('2026-10-05T09:00:00+03:30');
  await page.clock.install({time: start});
  await openCounter(page, 'en');
  const search = page.getByLabel('Find a design');
  await expect(search).toBeFocused();
  await page.clock.pauseAt(new Date(start.getTime() + 60_000));
  const searches = () =>
    page.evaluate(() => window.__vfRuntime.track.log.filter(event => event.event === 'search'));

  await search.fill('7k');
  await search.fill('7k2');
  await page.clock.runFor(999);
  expect(await searches()).toEqual([]);
  await page.clock.runFor(1);
  const settled = [{search_term: '7k2', results: 1}];
  expect(await searches()).toMatchObject(settled);

  await search.fill('rose');
  await search.fill('');
  await page.clock.runFor(1000);
  expect(await searches()).toMatchObject(settled);

  await search.fill('rose');
  await page.evaluate(() => window.__vfSite.navigate({view: 'home'}));
  await expect(page.locator('.vf-home-top')).toBeVisible();
  await page.clock.runFor(1000);
  expect(await searches()).toMatchObject(settled);
});

test('presentation copy feedback expires and ignores writes from a closed dialog', async ({
  page
}) => {
  const start = new Date('2026-10-05T09:00:00+03:30');
  await page.clock.install({time: start});
  await page.addInitScript(() => {
    window.clipboardWrites = [];
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: url => new Promise(resolve => window.clipboardWrites.push({url, resolve}))
      }
    });
  });
  await openCounter(page, 'en');
  await page.getByRole('button', {name: /^VF-7K2M4Q /}).click();
  const send = page.getByRole('button', {name: 'Send to customer'});
  const copy = page.getByRole('button', {name: 'Copy link', exact: true});
  const copied = page.getByRole('button', {name: 'Link copied', exact: true});
  await send.click();
  await page.clock.pauseAt(new Date(start.getTime() + 60_000));
  await copy.click();
  await expect(copy).toBeVisible();
  const writes = await page.evaluate(() => window.clipboardWrites.map(write => write.url));
  const share = await page.getByRole('link', {name: 'Share on WhatsApp'}).getAttribute('href');
  expect(writes).toEqual([new URL(share).searchParams.get('text').split('\n').at(-1)]);
  await page.evaluate(() => window.clipboardWrites[0].resolve());
  await expect(copied).toBeVisible();
  await page.clock.runFor(1999);
  await expect(copied).toBeVisible();
  await page.clock.runFor(1);
  await expect(copy).toBeVisible();

  await copy.click();
  await page.keyboard.press('Escape');
  await expect(copy).toHaveCount(0);
  await send.click();
  await page.evaluate(() => window.clipboardWrites[1].resolve());
  await expect(copy).toBeVisible();
  await expect(copied).toHaveCount(0);
});

test('adding the same presentation design again restarts the feedback timer', async ({page}) => {
  await page.clock.install();
  await openCounter(page, 'en');
  await page.getByRole('button', {name: /^VF-7K2M4Q /}).click();
  const viewer = page.getByRole('dialog', {name: 'Designs'});
  const add = viewer.getByRole('button', {name: 'Add to the order', exact: true});
  const added = viewer.getByRole('button', {name: 'Added', exact: true});
  await expect(add).toBeVisible();
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);

  await add.click();
  await expect(added).toBeVisible();
  await page.clock.runFor(1000);
  await added.click();
  await page.clock.runFor(1999);
  await expect(added).toBeVisible();
  await page.clock.runFor(1);
  await expect(add).toBeVisible();

  await page.keyboard.press('Escape');
  await page.getByRole('button', {name: 'Order, 2', exact: true}).click();
  await expect(page.getByRole('textbox', {name: 'Quantity'})).toHaveValue('2');
});

test('the counter presentation finds, quotes, shortlists and hands over an order', async ({
  page
}) => {
  await openSite(page, 'presentation', 'en');
  await page.keyboard.press('/');
  await expect(page.getByLabel('Find a design')).toBeFocused();
  // No site chrome: the page is the designs.
  await expect(page.locator('.vf-shell-header, .vf-shell-footer')).toHaveCount(0);
  // Part of a code and Enter open that design full screen.
  await page.getByLabel('Find a design').fill('7k2');
  await page.getByLabel('Find a design').press('Enter');
  const viewer = page.getByRole('dialog', {name: 'Designs'});
  await expect(viewer.getByText('VF-7K2M4Q')).toBeVisible();
  // Its sizes and extras, folded away until asked for, change the price it comes to.
  await expect(viewer.getByText('4,100,000 Toman')).toBeVisible();
  await expect(viewer.getByRole('button', {name: /Classic/})).toHaveCount(0);
  await viewer.getByRole('button', {name: 'Size and extras'}).click();
  await viewer.getByRole('button', {name: /Classic/}).click();
  await viewer.getByRole('button', {name: 'Glass vase'}).click();
  await expect(viewer.getByText('5,550,000 Toman')).toBeVisible();
  await viewer.getByRole('button', {name: 'Add to the order'}).click();
  await viewer.getByRole('button', {name: 'Add VF-7K2M4Q to the shortlist'}).click();
  await page.keyboard.press('Escape');
  await page.getByLabel('Find a design').fill('');
  await page.getByRole('button', {name: 'Add VF-8RD5WN to the shortlist'}).click();
  // The shortlist compares the starred designs and sends them as one link.
  await page.getByRole('button', {name: 'Shortlist, 2'}).click();
  const shortlist = page.getByRole('dialog', {name: 'Shortlist'});
  await expect(shortlist.getByRole('listitem')).toHaveCount(2);
  await shortlist.getByRole('button', {name: 'Send the shortlist'}).click();
  await expect(page.getByRole('dialog', {name: 'The customer’s shortlist'})).toBeVisible();
  await expect(page.getByRole('link', {name: 'Share on WhatsApp'})).toHaveAttribute(
    'href',
    /%2Fsaved%2F%3Fids%3DVF-7K2M4Q%252CVF-8RD5WN/
  );
  await page.keyboard.press('Escape');
  // The order opens in the customer's own bag.
  await page.getByRole('button', {name: 'Order, 1'}).click();
  await page.getByRole('button', {name: 'Hand over the order'}).click();
  const link = await page.getByRole('link', {name: 'Share on WhatsApp'}).getAttribute('href');
  const handed = new URL(decodeURIComponent(link.split('?text=')[1]));
  expect(handed.searchParams.get('lines')).toBe('VF-7K2M4Q.classic.vase.1');
  const phone = await page.context().newPage();
  await phone.goto(handed.pathname + handed.search);
  await expect(phone).toHaveURL(/\/bag\/$/);
  await expect(phone.getByText('VF-7K2M4Q').first()).toBeVisible();
  await expect(phone.getByText(/Classic · 20 stems · Glass vase/).first()).toBeVisible();
});

test('presentation sharing preserves the quoted size and extras on the customer’s phone', async ({
  page
}) => {
  await openCounter(page, 'en');
  await page.getByRole('button', {name: /^VF-7K2M4Q /}).click();
  const viewer = page.getByRole('dialog', {name: 'Designs'});
  await viewer.getByRole('button', {name: 'Size and extras'}).click();
  await viewer.getByRole('button', {name: /Classic/}).click();
  await viewer.getByRole('button', {name: 'Glass vase', exact: true}).click();
  await expect(viewer.getByText('5,550,000 Toman')).toBeVisible();
  await viewer.getByRole('button', {name: 'Send to customer'}).click();
  const href = await page.getByRole('link', {name: 'Share on WhatsApp'}).getAttribute('href');
  const shared = new URL(new URL(href).searchParams.get('text').split('\n').pop());
  expect(shared.searchParams.get('size')).toBe('classic');
  expect(shared.searchParams.get('addons')).toBe('vase');
  const phone = await page.context().newPage();
  await phone.goto(shared.href);
  await expect(phone.getByRole('radio', {name: 'Classic', exact: true})).toBeChecked();
  await expect(phone.getByRole('checkbox', {name: /Glass vase/})).toBeChecked();
  await expect(
    phone
      .getByText(/5,550,000 Toman/)
      .locator('visible=true')
      .first()
  ).toBeVisible();
  await phone.reload();
  await expect(
    phone
      .getByText(/5,550,000 Toman/)
      .locator('visible=true')
      .first()
  ).toBeVisible();
  // The same product opens with the quote's choices in Persian too.
  shared.pathname = shared.pathname.replace('/en/', '/fa/');
  await phone.goto(shared.href);
  await expect(phone.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(phone.getByRole('radio', {name: /کلاسیک/})).toBeChecked();
});

test('presentation settings reflect existing fullscreen and browser-initiated changes', async ({
  page
}) => {
  await page.addInitScript(() => {
    let active = true;
    const change = value => {
      active = value;
      document.dispatchEvent(new Event('fullscreenchange'));
    };
    Object.defineProperties(document, {
      fullscreenEnabled: {value: true},
      fullscreenElement: {get: () => (active ? document.documentElement : null)},
      exitFullscreen: {value: async () => change(false)}
    });
    HTMLElement.prototype.requestFullscreen = async () => change(true);
  });
  await openCounter(page, 'en');
  await page.getByRole('button', {name: 'Presentation settings'}).click();
  const fullscreen = page.getByRole('switch', {name: 'Full screen', exact: true});
  await expect(fullscreen).toBeChecked();
  await page.evaluate(() => document.exitFullscreen());
  await expect(fullscreen).not.toBeChecked();
  await fullscreen.press('Space');
  await expect(fullscreen).toBeChecked();
  await fullscreen.press('Space');
  await expect(fullscreen).not.toBeChecked();
});

test('presentation wake-lock rejection waits for a visibility change before retrying', async ({
  page
}) => {
  await page.clock.install();
  await page.addInitScript(() => {
    window.__vfWakeRequests = 0;
    Object.defineProperty(navigator, 'wakeLock', {
      value: {
        request: async () => {
          window.__vfWakeRequests++;
          await new Promise(resolve => setTimeout(resolve, 10));
          throw new DOMException('Screen lock denied', 'NotAllowedError');
        }
      }
    });
  });
  await openCounter(page, 'en');
  await page.clock.runFor(1_000);
  expect(await page.evaluate(() => window.__vfWakeRequests)).toBe(1);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.clock.runFor(1_000);
  expect(await page.evaluate(() => window.__vfWakeRequests)).toBe(2);
});

test('presentation releases a wake lock granted after the setting is turned off', async ({
  page
}) => {
  await page.addInitScript(() => {
    window.__vfWakeGrants = [];
    window.__vfWakeReleases = [];
    Object.defineProperty(navigator, 'wakeLock', {
      value: {
        request: () =>
          new Promise(resolve => {
            const request = window.__vfWakeGrants.length;
            const lock = new EventTarget();
            lock.release = async () => {
              window.__vfWakeReleases.push(request);
              lock.dispatchEvent(new Event('release'));
            };
            window.__vfWakeGrants.push(() => resolve(lock));
          })
      }
    });
  });
  await openCounter(page, 'en');
  await page.getByRole('button', {name: 'Presentation settings'}).click();
  const keepAwake = page.getByRole('switch', {name: 'Keep the screen on'});
  const grants = () => page.evaluate(() => window.__vfWakeGrants.length);
  const releases = () => page.evaluate(() => window.__vfWakeReleases);
  await expect.poll(grants).toBe(1);
  await keepAwake.press('Space');
  await expect(keepAwake).not.toBeChecked();
  await page.evaluate(() => window.__vfWakeGrants[0]());
  await expect.poll(releases).toEqual([0]);
  await expect.poll(grants).toBe(1);

  await keepAwake.press('Space');
  await expect.poll(grants).toBe(2);
  await page.evaluate(() => window.__vfWakeGrants[1]());
  await keepAwake.press('Space');
  await expect.poll(releases).toEqual([0, 1]);
});

for (const lang of ['en', 'fa']) {
  const labels =
    lang === 'en'
      ? {
          settings: 'Presentation settings',
          prices: 'Show prices',
          done: 'Done',
          order: 'Order, 1',
          viewer: 'Designs',
          add: 'Add to the order',
          search: 'Find a design',
          clear: 'Clear search and category',
          unlock: 'Enter the PIN'
        }
      : {
          settings: 'تنظیمات نمایش',
          prices: 'نمایش قیمت‌ها',
          done: 'انجام شد',
          order: 'سفارش، ۱',
          viewer: 'طرح‌ها',
          add: 'افزودن به سفارش',
          search: 'پیدا کردن طرح',
          clear: 'پاک کردن جست‌وجو و نوع',
          unlock: 'رمز را وارد کنید'
        };

  test(`presentation hides order prices and restores them when enabled (${lang})`, async ({
    page
  }) => {
    await openCounter(page, lang);
    await page.locator('.vf-presentation-tile').first().click();
    await page
      .getByRole('dialog', {name: labels.viewer})
      .getByRole('button', {name: labels.add, exact: true})
      .click();
    await page.keyboard.press('Escape');
    await page.getByRole('button', {name: labels.settings}).click();
    await page.getByRole('switch', {name: labels.prices, exact: true}).press('Space');
    await page.getByRole('button', {name: labels.done, exact: true}).click();
    await page.getByRole('button', {name: labels.order, exact: true}).click();
    const order = page.getByRole('dialog');
    await expect(order.locator('.ag-price')).toHaveText(['']);
    await expect(
      order.getByRole('textbox', {name: lang === 'en' ? 'Quantity' : 'تعداد'})
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('button', {name: labels.settings}).click();
    await page.getByRole('switch', {name: labels.prices, exact: true}).press('Space');
    await page.getByRole('button', {name: labels.done, exact: true}).click();
    await page.getByRole('button', {name: labels.order, exact: true}).click();
    await expect(order.locator('.ag-price')).toHaveCount(2);
    await expect(order.locator('.ag-price').first()).not.toHaveText('');
  });

  test(`presentation search recovery preserves PIN-protected device filters (${lang})`, async ({
    page
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem(
        'vf-presentation',
        JSON.stringify({readyOnly: true, hideSoldOut: true, pin: '2468'})
      )
    );
    await openCounter(page, lang);
    await page.getByLabel(labels.search).fill('nonexistent');
    await page.getByRole('button', {name: labels.clear, exact: true}).click();
    await expect(page.locator('.vf-presentation-tile')).toHaveCount(4);
    await page.getByRole('button', {name: labels.settings}).click();
    await expect(page.getByRole('dialog', {name: labels.unlock, exact: true})).toBeVisible();
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vf-presentation')))).toEqual({
      readyOnly: true,
      hideSoldOut: true,
      pin: '2468'
    });
    await page.reload();
    await expect(page.locator('.vf-presentation-tile')).toHaveCount(4);
  });

  test(`presentation keeps search usable with every customer tool on narrow screens (${lang})`, async ({
    page
  }) => {
    await page.addInitScript(() => {
      window.BarcodeDetector = class {};
    });
    await openCounter(page, lang);
    await page.locator('.vf-presentation-tile').first().click();
    await page
      .getByRole('dialog', {name: labels.viewer})
      .getByRole('button', {name: labels.add, exact: true})
      .click();
    await page.keyboard.press('Escape');
    for (const width of [320, 390]) {
      await page.setViewportSize({width, height: 844});
      await expect
        .poll(() => page.getByLabel(labels.search).evaluate(el => el.getBoundingClientRect().width))
        .toBeGreaterThan(150);
      await expect
        .poll(() =>
          page.locator('.vf-presentation-search').evaluate(el => el.getBoundingClientRect().width)
        )
        .toBeGreaterThanOrEqual(width - 48);
      await page.getByLabel(labels.search).fill('7k2');
      await expect(page.locator('.vf-presentation-tile')).toHaveCount(1);
      await expect(page.getByRole('button', {name: labels.settings})).toBeInViewport();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        )
      ).toBe(0);
    }
  });
}

test('the presentation settings sit behind their PIN once one is set', async ({page}) => {
  await openCounter(page, 'fa');
  const settings = page.getByRole('button', {name: 'تنظیمات نمایش'});
  const pin = page.getByLabel('تنظیمات قفل است.');
  const wrongPin = page.getByText('رمز درست نیست.');
  await settings.click();
  await page.getByLabel('رمز تنظیمات').fill('2468');
  await expect(page.getByText('رمز تعیین شد')).toBeVisible();
  await page.getByRole('button', {name: 'انجام شد', exact: true}).click();
  await settings.click();
  await expect(pin).toBeFocused();
  await pin.fill('1111');
  await expect(wrongPin).toBeVisible();
  await expect(pin).toHaveValue('');
  await pin.fill('۲۴');
  await expect(pin).toHaveValue('24');
  await expect(wrongPin).toBeHidden();
  await pin.press('Escape');
  await expect(pin).toBeHidden();
  await expect(settings).toBeFocused();
  await settings.click();
  await expect(pin).toHaveValue('');
  await expect(wrongPin).toBeHidden();
  await pin.fill('۲۴۶۸');
  await expect(page.getByRole('dialog', {name: 'تنظیمات نمایش'})).toBeVisible();
});

test('untouched, the presentation plays its designs; a touch keeps the one on screen', async ({
  page
}) => {
  await page.clock.install();
  await page.addInitScript(() =>
    localStorage.setItem('vf-presentation', JSON.stringify({slideshow: true}))
  );
  await openCounter(page, 'en');
  const viewer = page.getByRole('dialog', {name: 'Designs'});
  // Photos only: each design's code and price, without the controls.
  await page.clock.runFor(61_000);
  await expect(viewer.getByText('VF-7K2M4Q')).toBeVisible();
  await expect(viewer.getByText('1 of 6')).toBeHidden();
  await expect(viewer.getByRole('button', {name: 'Send to customer'})).toBeHidden();
  await page.clock.runFor(6_000);
  await expect(viewer.getByText('VF-3HX9TP')).toBeVisible();
  // A touch stops it on that design and brings the controls back.
  await page.mouse.click(5, 300);
  await expect(viewer.getByText('2 of 6')).toBeVisible();
  await page.clock.runFor(12_000);
  await expect(viewer.getByText('VF-3HX9TP')).toBeVisible();
});

test('presentation tiles are named with their price and Ready', async ({page}) => {
  await openCounter(page, 'en');
  const tile = page.getByRole('button', {name: 'Ready VF-3HX9TP 2,800,000 Toman'});
  await expect(tile).toBeVisible();
  await expect(tile).toHaveAccessibleDescription('Show VF-3HX9TP full screen');
});

test('a sold-out design is shown and starred, but not offered for sale', async ({page}) => {
  await openCounter(page, 'en');
  await page.getByRole('button', {name: /^VF-6MT3VY Sold out /}).click();
  const viewer = page.getByRole('dialog', {name: 'Designs'});
  await expect(viewer.getByText('Sold out')).toBeVisible();
  await expect(viewer.getByRole('button', {name: 'Add VF-6MT3VY to the shortlist'})).toBeVisible();
  await expect(viewer.getByRole('button', {name: 'Send to customer'})).toHaveCount(0);
  await expect(viewer.getByRole('button', {name: 'Add to the order'})).toHaveCount(0);
  await expect(viewer.getByRole('button', {name: 'Size and extras'})).toHaveCount(0);
});

test('a design that sells out after it was ordered is not handed over', async ({page}) => {
  // A live API that, from the next stock check, has VF-7K2M4Q sold out.
  let soldOut = false;
  await page.route('https://api.test/**', route =>
    route.fulfill({
      json: route.request().url().includes('/api/catalog/products?')
        ? {member: [{token: 'VF-7K2M4Q', inStock: !soldOut}]}
        : {}
    })
  );
  await page.addInitScript(() => {
    let runtime;
    Object.defineProperty(window, '__vfRuntime', {
      configurable: true,
      get: () => runtime,
      set: value => {
        runtime = value;
        const api = value.api;
        api.setBase('https://api.test');
      }
    });
  });
  await page.clock.install();
  await openCounter(page, 'en');
  await page.getByRole('button', {name: /^VF-7K2M4Q /}).click();
  const viewer = page.getByRole('dialog', {name: 'Designs'});
  await viewer.getByRole('button', {name: 'Add to the order'}).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', {name: /^Ready VF-8RD5WN /}).click();
  await viewer.getByRole('button', {name: 'Add to the order'}).click();
  await page.keyboard.press('Escape');
  soldOut = true;
  await page.clock.runFor(121_000);
  await expect(page.getByRole('button', {name: /^VF-7K2M4Q Sold out /})).toBeVisible();
  await page.getByRole('button', {name: 'Order, 2'}).click();
  const order = page.getByRole('dialog', {name: 'The customer’s order'});
  await expect(order.getByText(/Sold out/)).toBeVisible();
  await order.getByRole('button', {name: 'Hand over the order'}).click();
  const link = await page.getByRole('link', {name: 'Share on WhatsApp'}).getAttribute('href');
  const handed = new URL(decodeURIComponent(link.split('?text=')[1]));
  expect(handed.searchParams.get('lines')).toMatch(/^VF-8RD5WN\.[^,]*$/);
});

test('presentation keeps stock from the latest reconnect and stops polling after navigation', async ({
  page
}) => {
  await page.route('https://api.test/**', route => route.fulfill({json: {}}));
  await page.addInitScript(() => {
    window.stockRequests = [];
    let runtime;
    Object.defineProperty(window, '__vfRuntime', {
      configurable: true,
      get: () => runtime,
      set: value => {
        runtime = value;
        value.api.setBase('https://api.test');
        value.api.loadStock = () =>
          new Promise((resolve, reject) => window.stockRequests.push({resolve, reject}));
      }
    });
  });
  await page.clock.install();
  await openCounter(page, 'en');
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
  const requestCount = () => page.evaluate(() => window.stockRequests.length);
  expect(await requestCount()).toBe(1);

  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  expect(await requestCount()).toBe(2);
  const reply = (index, inStock) =>
    page.evaluate(
      async ([index, inStock]) => {
        window.stockRequests[index].resolve({'VF-7K2M4Q': {inStock}});
        await Promise.resolve();
      },
      [index, inStock]
    );
  const soldOut = page.getByRole('button', {name: /^VF-7K2M4Q Sold out /});
  await reply(1, false);
  await expect(soldOut).toBeVisible();
  await reply(0, true);
  await page.clock.runFor(100);
  await expect(soldOut).toBeVisible();

  await page.getByRole('button', {name: 'Return to display', exact: true}).click();
  await page.locator('.vf-display').press('Enter');
  await page.getByRole('button', {name: 'Seller tools', exact: true}).click();
  const tools = page.getByRole('dialog', {name: 'Seller tools', exact: true});
  const warning = tools.getByText('Stock updates are unavailable.', {exact: true});
  const updated = tools.getByText(/Stock last updated:/);
  await expect(updated).toBeVisible();
  const previousUpdate = await updated.textContent();
  await page.evaluate(() => {
    window.dispatchEvent(new Event('online'));
    window.stockRequests[2].reject(new Error('Stock unavailable'));
  });
  await expect(warning).toBeVisible();
  await expect(updated).toHaveText(previousUpdate);
  await page.clock.runFor(60_000);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await reply(3, false);
  await expect(warning).toHaveCount(0);
  await expect(updated).not.toHaveText(previousUpdate);

  await page.evaluate(() => window.__vfSite.navigate({view: 'home'}));
  await expect(page.locator('.vf-home-top')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await page.clock.runFor(121_000);
  expect(await requestCount()).toBe(4);
});

test('clearing the presentation’s shortlist can be undone', async ({page}) => {
  await openCounter(page, 'en');
  await page.getByRole('button', {name: 'Add VF-7K2M4Q to the shortlist'}).click();
  await page.getByRole('button', {name: 'Add VF-8RD5WN to the shortlist'}).click();
  await page.getByRole('button', {name: 'Shortlist, 2'}).click();
  await page.getByRole('dialog', {name: 'Shortlist'}).getByRole('button', {name: 'Clear'}).click();
  await expect(page.getByRole('button', {name: 'Shortlist, 0'})).toBeVisible();
  await page.getByRole('button', {name: 'Undo'}).click();
  await expect(page.getByRole('button', {name: 'Shortlist, 2'})).toBeVisible();
});

test('“Next customer” clears the last one’s search and shortlist, with an Undo', async ({page}) => {
  await openCounter(page, 'en');
  await expect(page.getByRole('button', {name: 'Next customer'})).toHaveCount(0);
  await page.getByRole('button', {name: 'Add VF-7K2M4Q to the shortlist'}).click();
  await page.getByLabel('Find a design').fill('orchid');
  await page.getByRole('button', {name: 'Next customer'}).click();
  await expect(page.getByRole('button', {name: 'Shortlist, 0'})).toBeVisible();
  await expect(page.getByLabel('Find a design')).toHaveValue('');
  await expect(page.getByRole('button', {name: 'Next customer'})).toHaveCount(0);
  await page.getByRole('button', {name: 'Undo'}).click();
  await expect(page.getByRole('button', {name: 'Shortlist, 1'})).toBeVisible();
  await expect(page.getByLabel('Find a design')).toHaveValue('orchid');
});

test('the slideshow clears only an unchanged shortlist that was handed over', async ({page}) => {
  await page.clock.install();
  await page.addInitScript(() =>
    localStorage.setItem('vf-presentation', JSON.stringify({slideshow: true}))
  );
  await openCounter(page, 'en');
  // Not handed over: the seller may only have stepped away.
  await page.getByRole('button', {name: 'Add VF-7K2M4Q to the shortlist'}).click();
  await page.clock.runFor(61_000);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', {name: 'Shortlist, 1'})).toBeVisible();
  // The seller adds another design after the first handoff.
  await page.getByRole('button', {name: 'Shortlist, 1'}).click();
  await page.getByRole('button', {name: 'Send the shortlist'}).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', {name: 'Add VF-8RD5WN to the shortlist'}).click();
  await page.clock.runFor(61_000);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', {name: 'Shortlist, 2'})).toBeVisible();
  // The updated shortlist has been handed over and has no further edits.
  await page.getByRole('button', {name: 'Shortlist, 2'}).click();
  await page.getByRole('button', {name: 'Send the shortlist'}).click();
  await page.keyboard.press('Escape');
  await page.clock.runFor(61_000);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', {name: 'Shortlist, 0'})).toBeVisible();
});

test('the slideshow shows each design at its own price', async ({page}) => {
  await page.clock.install();
  await page.addInitScript(() =>
    localStorage.setItem('vf-presentation', JSON.stringify({slideshow: true}))
  );
  await openCounter(page, 'en');
  await page.getByLabel('Find a design').fill('7k2');
  await page.getByLabel('Find a design').press('Enter');
  const viewer = page.getByRole('dialog', {name: 'Designs'});
  await viewer.getByRole('button', {name: 'Size and extras'}).click();
  await viewer.getByRole('button', {name: /Classic/}).click();
  await viewer.getByRole('button', {name: 'Glass vase'}).click();
  await expect(viewer.getByText('5,550,000 Toman')).toBeVisible();
  await page.clock.runFor(61_000);
  await expect(viewer.getByText('4,100,000 Toman')).toBeVisible();
});

test('untouched, the full-screen view leaves only the photo, code and price', async ({page}) => {
  await page.clock.install();
  await openCounter(page, 'en');
  await page.getByRole('button', {name: /^VF-7K2M4Q /}).click();
  const viewer = page.getByRole('dialog', {name: 'Designs'});
  await expect(viewer.getByText('1 of 6')).toBeVisible();
  await page.clock.runFor(4_500);
  await expect(viewer.getByText('1 of 6')).toBeHidden();
  await expect(viewer.getByRole('button', {name: 'Send to customer'})).toBeHidden();
  await expect(viewer.getByText('VF-7K2M4Q')).toBeVisible();
  await expect(viewer.getByText('4,100,000 Toman')).toBeVisible();
  // A touch brings the controls back.
  await page.mouse.click(5, 300);
  await expect(viewer.getByText('1 of 6')).toBeVisible();
});

test('scanning a design’s tag opens it full screen', async ({page}) => {
  // A stand-in camera and QR reader: the tag holds the design's product page address.
  await page.addInitScript(() => {
    const canvas = document.createElement('canvas');
    canvas.getContext('2d').fillRect(0, 0, 10, 10);
    navigator.mediaDevices.getUserMedia = async () => canvas.captureStream();
    // @ts-ignore
    window.BarcodeDetector = class {
      async detect() {
        return [{rawValue: location.origin + '/en/product/VF-8RD5WN/'}];
      }
    };
  });
  await openCounter(page, 'en');
  await page
    .locator('.vf-presentation-bar')
    .getByRole('button', {name: 'Scan a tag', exact: true})
    .click();
  const viewer = page.getByRole('dialog', {name: 'Designs'});
  await expect(viewer.getByText('VF-8RD5WN')).toBeVisible();
  await expect(viewer.getByText('1 of 1')).toBeVisible();
});

test('scanner feedback resets between camera sessions', async ({page}) => {
  await page.addInitScript(() => {
    let attempts = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      attempts++;
      if (attempts === 1) throw new DOMException('Permission denied', 'NotAllowedError');
      return document.createElement('canvas').captureStream();
    };
    window.BarcodeDetector = class {
      async detect() {
        return attempts === 2 ? [{rawValue: 'VF-NOPE00'}] : [];
      }
    };
  });
  await openCounter(page, 'en');
  const scan = page
    .locator('.vf-presentation-bar')
    .getByRole('button', {name: 'Scan a tag', exact: true});
  const dialog = page.getByRole('dialog', {name: 'Scan a design’s tag'});
  const blocked = dialog.getByText('The camera isn’t available.', {exact: false});
  const unknown = dialog.getByText('This code isn’t one of the shop’s designs.');

  await scan.click();
  await expect(blocked).toBeVisible();
  await dialog.getByRole('button', {name: 'Close'}).click();
  await scan.click();
  await expect(unknown).toBeVisible();
  await expect(blocked).toHaveCount(0);
  await dialog.getByRole('button', {name: 'Close'}).click();
  await scan.click();
  await expect(dialog).toBeVisible();
  await expect(unknown).toHaveCount(0);
});

test('closing the scanner releases its video and ignores late camera results', async ({page}) => {
  await page.addInitScript(() => {
    localStorage.setItem('vf-presentation', JSON.stringify({displayMode: 'tv'}));
    const canvas = document.createElement('canvas');
    const camera = {
      streams: [],
      reads: [],
      grantFirstPermission: null,
      resolveOldRead: null
    };
    window.testCamera = camera;
    navigator.mediaDevices.getUserMedia = () => {
      const stream = canvas.captureStream();
      camera.streams.push(stream);
      if (camera.streams.length === 1) {
        return new Promise(resolve => {
          camera.grantFirstPermission = () => resolve(stream);
        });
      }
      return Promise.resolve(stream);
    };
    window.BarcodeDetector = class {
      detect(video) {
        const index = camera.streams.indexOf(video.srcObject);
        camera.reads.push(index);
        if (index === 1) {
          return new Promise(resolve => {
            camera.resolveOldRead = () => resolve([{rawValue: 'VF-8RD5WN'}]);
          });
        }
        return Promise.resolve([]);
      }
    };
  });
  await openSite(page, 'presentation', 'en');
  await page.locator('.vf-display').press('Enter');
  const tools = page.getByRole('dialog', {name: 'Seller tools'});
  await tools.getByRole('button', {name: 'Browse designs', exact: true}).click();
  await page.clock.install();
  const scan = page
    .locator('.vf-presentation-bar')
    .getByRole('button', {name: 'Scan a tag', exact: true});
  const dialog = page.getByRole('dialog', {name: 'Scan a design’s tag'});
  const video = dialog.locator('video');
  const tracks = () =>
    page.evaluate(() => window.testCamera.streams.map(stream => stream.getTracks()[0].readyState));

  await scan.click();
  await expect.poll(tracks).toEqual(['live']);
  await dialog.getByRole('button', {name: 'Close'}).click();
  await scan.click();
  await expect.poll(() => page.evaluate(() => window.testCamera.reads)).toEqual([1]);
  await page.evaluate(() => window.testCamera.grantFirstPermission());
  await expect.poll(tracks).toEqual(['ended', 'live']);
  expect(await video.evaluate(el => el.srcObject === window.testCamera.streams[1])).toBe(true);

  await dialog.dispatchEvent('keydown', {key: 'BrowserBack'});
  await expect(tools).toBeVisible();
  await expect.poll(tracks).toEqual(['ended', 'ended']);
  await tools.getByRole('button', {name: 'Scan a tag', exact: true}).click();
  await expect.poll(() => page.evaluate(() => window.testCamera.reads[1])).toBe(2);
  await page.evaluate(() => window.testCamera.resolveOldRead());
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('dialog', {name: 'Designs'})).toHaveCount(0);
  expect(await video.evaluate(el => el.srcObject === window.testCamera.streams[2])).toBe(true);

  await dialog.getByRole('button', {name: 'Close'}).click();
  await expect(video).toHaveCount(0);
  await expect.poll(tracks).toEqual(['ended', 'ended', 'ended']);
  const reads = await page.evaluate(() => window.testCamera.reads);
  await page.clock.runFor(500);
  expect(await page.evaluate(() => window.testCamera.reads)).toEqual(reads);
});
