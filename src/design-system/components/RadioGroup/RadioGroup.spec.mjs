import {test, expect} from '@playwright/test';
import {expectAccessible, openComponent} from '../../../../e2e/component-test.mjs';

// React Aria's RadioGroup.
test.beforeEach(({page}) => openComponent(page, 'RadioGroup'));

test('one Tab stop; arrows skip disabled radios; label alone names a radio', async ({page}) => {
  const group = page.getByRole('radiogroup', {name: 'Payment'});
  const card = group.getByRole('radio', {name: 'Card', exact: true});
  await expect(card).toBeChecked();
  await expect(card).toHaveAccessibleDescription('Transfer');
  await card.focus();
  await page.keyboard.press('ArrowDown');
  await expect(group.getByRole('radio', {name: 'WhatsApp'})).toBeChecked();
  await expect(page.locator('output[data-test=pay]')).toHaveText('wa');
  // Tab leaves the group: the radios are one stop.
  await page.keyboard.press('Tab');
  await expect(group.getByRole('radio', {name: 'Card', exact: true})).not.toBeFocused();
  await expect(group.locator('input:focus')).toHaveCount(0);
  await group.getByText('Card').click();
  await expect(page.locator('output[data-test=pay]')).toHaveText('card');
});

test('the error replaces the hint and describes the group, which is required and invalid', async ({
  page
}) => {
  const group = page.getByRole('radiogroup', {name: 'Gift wrap'});
  await expect(group).toHaveAccessibleDescription('Choose one');
  await expect(group).toHaveAttribute('aria-invalid', 'true');
  await expect(group).toHaveAttribute('aria-required', 'true');
});

test('passes axe in English and Persian', async ({page}) => {
  await expectAccessible(page, 'RadioGroup');
});

for (const lang of ['en', 'fa']) {
  test(`controlled and unselected values, refs and form serialization (${lang})`, async ({
    page
  }) => {
    await openComponent(page, 'RadioGroup', lang);
    const group = page.getByRole('radiogroup', {name: 'Payment'});
    const card = group.getByRole('radio', {name: 'Card', exact: true});
    const form = page.locator('[data-test="payment-form"]');
    const selected = () => form.evaluate(node => new FormData(node).get('pay'));
    await expect(group.locator('xpath=..')).toHaveCSS('gap', '16px');
    await page.getByRole('button', {name: 'Focus card'}).click();
    await expect(page.locator('[data-test="group-ref"]')).toHaveText('FIELDSET');
    await expect(card).toBeFocused();
    expect(await selected()).toBe('card');
    await page.keyboard.press('ArrowDown');
    await expect(group.getByRole('radio', {name: 'WhatsApp'})).toBeChecked();
    expect(await selected()).toBe('wa');
    await page.keyboard.press('ArrowUp');
    await expect(card).toBeChecked();
    const unselected = page.getByRole('radiogroup', {name: 'Unselected'});
    await expect(unselected.getByRole('radio', {checked: true})).toHaveCount(0);
    await unselected.getByText('Two').click();
    await expect(unselected.getByRole('radio', {name: 'Two'})).toBeChecked();
    await expect(page.getByRole('radio', {name: 'Locked item'})).toBeDisabled();
  });
}
