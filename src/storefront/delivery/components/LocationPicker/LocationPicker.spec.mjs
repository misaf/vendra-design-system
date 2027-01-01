import {test, expect} from '@playwright/test';
import {
  expectStorefrontAccessible,
  openStorefrontComponent,
  stubMapTiles
} from '../../../../../e2e/component-test.mjs';

test.beforeEach(({page}) => stubMapTiles(page));

test('the map is labelled and described by its status and error', async ({page}) => {
  await openStorefrontComponent(page, 'LocationPicker');
  const map = page.getByRole('region', {name: 'Delivery pin'});
  await expect(map).toHaveAccessibleDescription(
    'Move the map to put the pin on the door Pin the address to continue'
  );
  await expect(map).toHaveAttribute('dir', 'ltr');
});

test('moving the map with the keyboard sets the pin under the centre', async ({page}) => {
  await openStorefrontComponent(page, 'LocationPicker');
  const map = page.locator('#pin.leaflet-container');
  await expect(map).toBeVisible();
  await map.focus();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('output[data-test=location]')).toHaveText(/^35\.\d{4},50\.\d{4}$/);
  await expect(page.getByRole('region', {name: 'Delivery pin'})).toHaveAccessibleDescription(
    'Pinned'
  );
});

test('passes axe in English and Persian', async ({page}) => {
  await expectStorefrontAccessible(page, 'LocationPicker');
});

test('resizing keeps the unselected state and a saved point moves the map', async ({page}) => {
  await openStorefrontComponent(page, 'LocationPicker');
  await expect(page.locator('[data-test=ready]')).toHaveText('Ready');
  const location = page.locator('[data-test=location]');
  await expect(location).toHaveText('');
  await page.getByRole('button', {name: 'Resize map'}).click();
  await expect(page.locator('.ag-location__map')).toHaveCSS('block-size', '220px');
  await expect(location).toHaveText('');
  await page.getByRole('button', {name: 'Choose saved point'}).click();
  await expect(location).toHaveText('35.8200,50.9500');
  await page.getByRole('button', {name: 'Fail map'}).click();
  await expect(page.locator('[data-test=failure]')).toHaveText('Unavailable');
});
test('geolocation chooses the rounded point or reports denial', async ({page, context}) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({latitude: 35.82, longitude: 50.95});
  await openStorefrontComponent(page, 'LocationPicker');
  await expect(page.locator('[data-test=ready]')).toHaveText('Ready');
  await page.getByRole('button', {name: 'Use my location'}).click();
  await expect(page.locator('[data-test=location]')).toHaveText('35.8200,50.9500');
});
test('geolocation denial reports the error', async ({page}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'geolocation', {
      value: {getCurrentPosition: (_, error) => error({code: 1})}
    })
  );
  await openStorefrontComponent(page, 'LocationPicker');
  await page.getByRole('button', {name: 'Use my location'}).click();
  await expect(page.locator('[data-test=failure]')).toHaveText('Unavailable');
});
