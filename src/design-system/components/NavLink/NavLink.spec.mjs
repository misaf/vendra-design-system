import {test, expect} from '@playwright/test';
import {expectAccessible, hover, openComponent} from '../../../../e2e/component-test.mjs';

test('current is aria-current="page"; without href it is a button', async ({page}) => {
  await openComponent(page, 'NavLink');
  await expect(page.getByRole('link', {name: 'Shop'})).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('link', {name: 'Journal'})).not.toHaveAttribute('aria-current');
  await page.getByRole('button', {name: 'Weddings'}).click();
  await expect(page.locator('output[data-test=opened]')).toHaveText('weddings');
});

test("the menu style's chevron mirrors in Persian", async ({page}) => {
  await openComponent(page, 'NavLink', 'fa');
  for (const link of [
    page.getByRole('button', {name: 'Weddings'}),
    page.getByRole('link', {name: 'Orders'})
  ]) {
    await expect(link.locator('.ag-nav__chev')).not.toHaveCSS('transform', 'none');
  }
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'NavLink');
});

test('all variants retain current color, hover, focus and root overrides in both directions', async ({
  page
}) => {
  for (const lang of ['en', 'fa']) {
    await openComponent(page, 'NavLink', lang);
    const header = page.getByRole('link', {name: 'Shop'});
    const footer = page.getByRole('link', {name: 'Account'});
    const menu = page.getByRole('link', {name: 'Orders'});
    const token = (locator, property, name) =>
      locator.evaluate(
        (element, [property, name]) => {
          const sample = document.createElement('span');
          sample.style.setProperty(property, `var(${name})`);
          element.append(sample);
          const expected = getComputedStyle(sample).getPropertyValue(property);
          sample.remove();
          return expected;
        },
        [property, name]
      );
    await expect(header).toHaveClass(/ag-nav--header/);
    await expect(footer).toHaveClass(/ag-nav--footer/);
    await expect(footer).toHaveClass(/account-link/);
    await expect(footer).toHaveAttribute('data-test', 'footer-link');
    await expect(footer).toHaveCSS('margin-top', '16px');
    await expect(footer).toHaveCSS('font-size', await token(footer, 'font-size', '--text-lg'));
    await expect(menu).toHaveClass(/ag-nav--menu/);
    await expect(menu).toHaveCSS('display', 'flex');
    for (const link of [header, footer, menu]) {
      await expect(link).toHaveAttribute('aria-current', 'page');
      const currentColor = await token(link, 'color', '--text-accent');
      await expect(link).toHaveCSS('color', currentColor);
      await expect(link).toHaveCSS('text-decoration-line', 'none');
      await hover(page, link);
      await expect(link).toHaveCSS('color', currentColor);
    }
    await hover(page, header);
    await expect(header).toHaveCSS(
      'background-color',
      await token(header, 'background-color', '--surface-muted')
    );
    await hover(page, footer);
    await expect(footer).toHaveCSS('text-decoration-line', 'underline');
    const journal = page.getByRole('link', {name: 'Journal'});
    await expect(journal).toHaveCSS('color', await token(journal, 'color', '--text-body'));
    await expect(journal).toHaveCSS('text-decoration-line', 'none');
    const help = page.getByRole('link', {name: 'Help'});
    await expect(help).toHaveCSS('text-decoration-line', 'none');
    await expect(help).toHaveCSS(
      'color',
      await help.evaluate(link => getComputedStyle(link.parentElement).color)
    );
    await page.keyboard.press('Tab');
    await header.focus();
    await expect(header).toHaveCSS('outline-style', 'solid');
  }
});

test('empty href preserves the button tag, native ref and keyboard activation', async ({page}) => {
  await openComponent(page, 'NavLink');
  const button = page.getByRole('button', {name: 'Empty href'});
  await expect(button).toHaveAttribute('data-ref-tag', 'BUTTON');
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('output[data-test=presses]')).toHaveText('1');
  await page.keyboard.press('Space');
  await expect(page.locator('output[data-test=presses]')).toHaveText('2');
  const link = page.getByRole('link', {name: 'Journal'});
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#journal$/);
});
