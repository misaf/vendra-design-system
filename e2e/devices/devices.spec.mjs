import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {test, expect} from '@playwright/test';
import {openSite} from '../helpers.mjs';

test.beforeEach(({}, info) => {
  test.skip(
    !['touch-phone', 'tablet', 'tv'].includes(info.project.name),
    'dedicated device projects'
  );
});

for (const lang of ['en', 'fa']) {
  test(`device layout and input (${lang})`, async ({page}, info) => {
    await page.addInitScript(
      mode =>
        localStorage.setItem(
          'vf-presentation',
          JSON.stringify({displayMode: mode, displayLayout: 'pair'})
        ),
      info.project.name === 'tv' ? 'tv' : 'tablet'
    );
    await openSite(page, 'presentation', lang);
    await expect(page.locator('.vf-display-photo').first()).toBeVisible();
    const first = await page.locator('.vf-display-code').first().textContent();
    if (info.project.name === 'tv')
      await page.keyboard.press(lang === 'en' ? 'ArrowRight' : 'ArrowLeft');
    else {
      const session = await page.context().newCDPSession(page);
      const {width, height} = page.viewportSize();
      const x = lang === 'en' ? width * 0.8 : width * 0.2;
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{x, y: height / 2}]
      });
      for (let step = 1; step <= 8; step++)
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{x: x + ((width - 2 * x) * step) / 8, y: height / 2}]
        });
      await session.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    }
    await expect(page.locator('.vf-display-code').first()).not.toHaveText(first);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0);
    await page.setViewportSize({width: 390, height: 844});
    await expect(page.locator('.vf-display-photo')).toHaveCount(1);
  });
}

test('first visit prepares offline shell and a full collection survives reconnect and update', async ({
  page,
  context
}) => {
  test.skip(process.env.E2E_TARGET !== 'build', 'service worker is production only');
  await openSite(page, 'presentation', 'en');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-offline-status="ready"]')).toBeVisible({timeout: 60000});
  await page.keyboard.press('Escape');
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.vf-display-photo').first()).toBeVisible();
  const seen = new Set();
  for (let index = 0; index < 12; index++) {
    const previous = await page.locator('.vf-display-code').first().textContent();
    seen.add(previous);
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.vf-display-code').first()).not.toHaveText(previous);
    await expect(page.locator('.vf-display-photo').first()).toBeVisible();
    expect(
      await page
        .locator('.vf-display-photo')
        .first()
        .evaluate(image => image.complete && image.naturalWidth > 0)
    ).toBe(true);
  }
  expect(seen.size).toBe(6);
  await context.setOffline(false);
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await expect(page.locator('.vf-display-photo').first()).toBeVisible();
  await page.reload();
  await expect(page.locator('.vf-display-photo').first()).toBeVisible();
});

test('the worker revalidates fixed URLs and keeps hashed build files cache first', async ({
  page,
  context
}, info) => {
  test.skip(info.project.name !== 'tablet', 'one production cache-strategy check');
  const photo = '/assets/test-mutable-photo.svg';
  const hashed = '/_next/static/chunks/test-build-AbCd1234.css';
  let revision = 'original';
  let cacheControl = 'public, max-age=86400';
  let buildRequests = 0;
  await context.route('**' + photo, route =>
    route.fulfill({body: revision, headers: {'cache-control': cacheControl}})
  );
  await context.route('**' + hashed, route => {
    buildRequests++;
    return route.fulfill({body: 'hashed stylesheet'});
  });
  // Presentation prepares its offline collection through the same file write queue.
  await openSite(page, 'home', 'en');
  await page.evaluate(() => navigator.serviceWorker.register('/sw.js').then(() => undefined));
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  const read = path => page.evaluate(url => fetch(url).then(response => response.text()), path);
  const cached = path =>
    page.evaluate(async url => {
      const scope = new URL((await navigator.serviceWorker.ready).scope).pathname;
      const store = await caches.open('vf-' + encodeURIComponent(scope) + '-files-next-v1');
      return (await store.match(url))?.text();
    }, path);
  expect(await read(photo)).toBe('original');
  expect(await read(hashed)).toBe('hashed stylesheet');
  await expect.poll(() => cached(photo)).toBe('original');
  await expect.poll(() => cached(hashed)).toBe('hashed stylesheet');

  revision = 'replacement';
  expect(await read(photo)).toBe('original');
  await expect.poll(() => cached(photo)).toBe('replacement');
  expect(await read(photo)).toBe('replacement');
  expect(await read(hashed)).toBe('hashed stylesheet');
  expect(buildRequests).toBe(1);

  await context.setOffline(true);
  await context.unroute('**' + photo);
  expect(await read(photo)).toBe('replacement');

  await context.setOffline(false);
  cacheControl = 'no-store';
  await context.route('**' + photo, route =>
    route.fulfill({body: revision, headers: {'cache-control': cacheControl}})
  );
  await read(photo);
  await expect.poll(() => cached(photo)).toBeUndefined();
});

test('seller tools refresh the displayed photo at the same URL and keep it offline', async ({
  page,
  context
}, info) => {
  test.skip(info.project.name !== 'tablet', 'one production photo-refresh check');
  await openSite(page, 'presentation', 'en');
  await page.keyboard.press('Enter');
  const ready = page.locator('[data-offline-status="ready"]');
  await expect(ready).toBeVisible({timeout: 60000});
  const photo = page.locator('.vf-display-photo').first();
  const original = await photo.evaluate(image => image.currentSrc);
  const replacementColor = [12, 34, 56, 255];
  const visibleColor = () =>
    photo.evaluate(image => {
      if (!image.complete || !image.naturalWidth) return null;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const paint = canvas.getContext('2d');
      paint.drawImage(image, 0, 0, 1, 1);
      return [...paint.getImageData(0, 0, 1, 1).data];
    });
  expect(await visibleColor()).not.toEqual(replacementColor);
  await context.route(original, route =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="13"><rect width="100%" height="100%" fill="#0c2238"/></svg>'
    })
  );
  const refresh = page.getByRole('button', {name: 'Refresh photos', exact: true});
  await refresh.click();
  await expect(ready).toBeVisible({timeout: 60000});
  await expect.poll(visibleColor).toEqual(replacementColor);
  expect(await photo.evaluate(image => image.currentSrc)).toContain('vf-photo-revision=');
  await context.setOffline(true);
  await expect(refresh).toBeDisabled();
  await context.unroute(original);
  await page.reload();
  await expect.poll(visibleColor).toEqual(replacementColor);
});

test('a new service worker activates without interrupting an open display', async ({
  page
}, info) => {
  test.skip(
    process.env.E2E_TARGET !== 'build' || info.project.name !== 'tv',
    'one production update check'
  );
  await openSite(page, 'presentation', 'en');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-offline-status="ready"]')).toBeVisible({timeout: 60000});
  await page.keyboard.press('Escape');
  const code = await page.locator('.vf-display-code').textContent();
  const workerPath = fileURLToPath(new URL('../../.generated/export/sw.js', import.meta.url));
  const original = await fs.readFile(workerPath, 'utf8');
  try {
    await fs.writeFile(workerPath, original + '\n// test revision ' + Date.now());
    await page.evaluate(async () => {
      const changed = new Promise(resolve =>
        navigator.serviceWorker.addEventListener('controllerchange', resolve, {once: true})
      );
      await (await navigator.serviceWorker.getRegistration()).update();
      await changed;
    });
    await expect(page.locator('.vf-display-code')).toHaveText(code);
    await expect(page.locator('.vf-display-photo')).toBeVisible();
  } finally {
    await fs.writeFile(workerPath, original);
  }
});

test('a setup link can be reviewed on a fresh device before applying its preferences', async ({
  page,
  browser
}) => {
  await page.addInitScript(() =>
    localStorage.setItem('vf-presentation', JSON.stringify({displayMode: 'tv'}))
  );
  await openSite(page, 'presentation', 'en');
  await page.keyboard.press('Enter');
  await page.getByRole('button', {name: 'Set up this display', exact: true}).click();
  await page.getByText('Transfer display setup', {exact: true}).click();
  const link = await page
    .getByRole('link', {name: 'Open shareable setup link', exact: true})
    .getAttribute('href');
  const destination = await browser.newContext();
  try {
    const next = await destination.newPage();
    await next.goto(link);
    // The display is prerendered before its keyboard handlers and mount effects are ready.
    await next.waitForFunction(
      () => window.__vfRuntime?.rendered && !document.getElementById('root')?.inert
    );
    await expect(next.locator('.vf-display')).toHaveAttribute('data-mode', 'tablet');
    await next.keyboard.press('Enter');
    await next.getByRole('button', {name: 'Review shared setup', exact: true}).click();
    await next.getByText('Transfer display setup', {exact: true}).click();
    await next.getByRole('button', {name: 'Apply setup', exact: true}).click();
    expect(
      await next.evaluate(() => JSON.parse(localStorage.getItem('vf-presentation')).displayMode)
    ).toBe('tv');
  } finally {
    await destination.close();
  }
});

for (const lang of ['en', 'fa']) {
  test(`narrow purchase panels keep size prices readable (${lang})`, async ({page}, info) => {
    test.skip(info.project.name === 'tv', 'touch purchase panels');
    if (info.project.name === 'tablet') await page.setViewportSize({width: 768, height: 1024});
    await openSite(page, 'product', lang);
    const tiles = page.locator('.vf-product-sizes .ag-choice');
    const boxes = await tiles.evaluateAll(elements =>
      elements.map(element => {
        const box = element.getBoundingClientRect();
        return {
          x: box.x,
          y: box.y,
          width: box.width,
          height: box.height,
          overflow: element.scrollWidth > element.clientWidth
        };
      })
    );
    expect(boxes).toHaveLength(3);
    expect(boxes.every(box => box.width >= 280 && box.height >= 44 && !box.overflow)).toBe(true);
    expect(boxes[1].y).toBeGreaterThanOrEqual(boxes[0].y + boxes[0].height);
    await tiles.nth(1).tap();
    await expect(tiles.nth(1)).toHaveAttribute('data-selected', 'true');
  });

  test(`short landscape leaves content clear of the shell (${lang})`, async ({page}, info) => {
    test.skip(info.project.name !== 'touch-phone', 'phone rotation');
    // Keep the first-visit notice present: this formerly covered almost the whole screen together
    // with the header and purchase/navigation bars at 667 x 375.
    await page.addInitScript(() => localStorage.removeItem('vf-consent'));
    await page.setViewportSize({width: 667, height: 375});
    await openSite(page, 'product', lang);
    await expect(page.locator('.vf-shell-consent')).toBeAttached();
    const gallery = await page.locator('.ag-gallery__track').boundingBox();
    const details = await page.locator('.vf-product-details').boundingBox();
    expect(Math.abs(gallery.y - details.y)).toBeLessThan(1);
    expect(gallery.height).toBeLessThanOrEqual(375 * 0.7 + 1);
    for (const selector of ['.vf-shell-header', '.vf-shell-bottom-bar'])
      await expect(page.locator(selector)).toHaveCSS('position', 'static');
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.style.getPropertyValue('--vf-bottom-bar'))
      )
      .toBe('0px');
    await page.locator('.vf-product-title h1').scrollIntoViewIfNeeded();
    await expect(page.locator('.vf-product-title h1')).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await page.setViewportSize({width: 390, height: 844});
    await expect(page.locator('.vf-shell-header')).toHaveCSS('position', 'sticky');
    await expect
      .poll(() =>
        page.evaluate(() =>
          parseFloat(document.documentElement.style.getPropertyValue('--vf-bottom-bar'))
        )
      )
      .toBeGreaterThan(0);
  });
}
