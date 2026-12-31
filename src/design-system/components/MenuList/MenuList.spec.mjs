import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

test('a navigation landmark named by its title, one list item per child', async ({page}) => {
  await openComponent(page, 'MenuList');
  const explore = page.getByRole('navigation', {name: 'Explore'});
  await expect(explore.getByRole('listitem')).toHaveCount(2);
  await expect(explore.getByRole('link')).toHaveText(['Weddings', 'Journal']);
  await expect(page.getByRole('navigation', {name: 'Help pages'})).toBeVisible();
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'MenuList');
});

test('retains explicit labels, root overrides, list defaults and contextual inverse colors', async ({
  page
}) => {
  for (const lang of ['en', 'fa']) {
    await openComponent(page, 'MenuList', lang);
    const account = page.getByRole('navigation', {name: 'Account pages'});
    await expect(account).toHaveClass(/account-menu/);
    await expect(account).toHaveAttribute('data-test', 'account-menu');
    await expect(account).toHaveCSS('margin-top', '16px');
    await expect(account.locator('.ag-menu__title')).toHaveText('Account');
    const list = account.locator('ul');
    await expect(list).toHaveCSS('list-style-type', 'none');
    await expect(list).toHaveCSS('display', 'flex');
    await expect(list).toHaveCSS('flex-direction', 'column');
    await expect(list).toHaveCSS('margin', '0px');
    await expect(list).toHaveCSS('padding', '0px');
    await expect(account.getByRole('link', {name: 'Orders'})).toHaveAttribute(
      'aria-current',
      'page'
    );
    await account.evaluate(nav => nav.classList.add('ag-menu--inverse'));
    const inverseColors = () =>
      account.evaluate(nav => {
        const color = (element, token) => {
          const sample = document.createElement('span');
          sample.style.color = `var(${token})`;
          nav.append(sample);
          const expected = getComputedStyle(sample).color;
          sample.remove();
          return [getComputedStyle(element).color, expected];
        };
        return [
          color(nav, '--text-on-inverse'),
          color(nav.querySelector('.ag-menu__title'), '--text-inverse-muted'),
          color(nav.querySelector('[aria-current="page"]'), '--text-accent'),
          color(nav.querySelector('a[href="#profile"]'), '--text-on-inverse')
        ];
      });
    await expect
      .poll(async () => {
        const styles = await inverseColors();
        return styles.map(([actual, expected]) => actual === expected);
      })
      .toEqual([true, true, true, true]);
  }
});
