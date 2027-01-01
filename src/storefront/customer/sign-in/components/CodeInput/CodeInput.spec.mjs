import {test, expect} from '@playwright/test';
import {
  expectStorefrontAccessible,
  openStorefrontComponent
} from '../../../../../../e2e/component-test.mjs';

test('keeps digits only, accepts Persian digits and completes once', async ({page}) => {
  await openStorefrontComponent(page, 'CodeInput');
  const field = page.getByRole('textbox', {name: 'Code'});
  await expect(field).toHaveAttribute('inputmode', 'numeric');
  await expect(field).toHaveAttribute('autocomplete', 'one-time-code');
  await field.pressSequentially('1a2-۳');
  await expect(page.locator('output[data-test=code]')).toHaveText('123');
  await expect(page.locator('output[data-test=completed]')).toHaveText('');
  await field.pressSequentially('۴5');
  await expect(page.locator('output[data-test=code]')).toHaveText('12345');
  await expect(page.locator('output[data-test=completed]')).toHaveText('12345');
  await field.press('End');
  await field.pressSequentially('9');
  await expect(page.locator('output[data-test=code]')).toHaveText('12345');
});

test('fills itself from the SMS where the browser can (Web OTP)', async ({page}) => {
  await page.addInitScript(() => {
    window.OTPCredential = function OTPCredential() {};
    window.__otp = [];
    Object.defineProperty(navigator, 'credentials', {
      value: {
        get: options => {
          window.__otp.push(options);
          return new Promise(resolve => setTimeout(() => resolve({code: '۵۴۳۲۱'}), 200));
        }
      }
    });
  });
  await openStorefrontComponent(page, 'CodeInput');
  await expect(page.locator('output[data-test=completed]')).toHaveText('54321');
  await expect(page.getByRole('textbox', {name: 'Code'})).toHaveValue('54321');
  const asked = await page.evaluate(() =>
    window.__otp.map(options => [
      options.otp.transport.join(),
      options.signal instanceof AbortSignal
    ])
  );
  // One request per field on screen (React's dev double effect aborts the first).
  expect(asked.at(-1)).toEqual(['sms', true]);
});

test('passes axe in English and Persian', async ({page}) => {
  await expectStorefrontAccessible(page, 'CodeInput');
});

test('ignores a late SMS after Web OTP is disabled', async ({page}) => {
  await page.addInitScript(() => {
    window.OTPCredential = function OTPCredential() {};
    window.__pendingOtp = [];
    Object.defineProperty(navigator, 'credentials', {
      value: {
        get: options =>
          new Promise(resolve => {
            window.__pendingOtp.push({options, resolve});
          })
      }
    });
  });
  await openStorefrontComponent(page, 'CodeInput');
  await expect.poll(() => page.evaluate(() => window.__pendingOtp.length)).toBeGreaterThan(0);
  await page.getByRole('button', {name: 'Disable SMS autofill'}).click();
  await expect
    .poll(() =>
      page.evaluate(() => window.__pendingOtp.every(request => request.options.signal.aborted))
    )
    .toBe(true);
  await page.evaluate(async () => {
    for (const request of window.__pendingOtp) request.resolve({code: '12345'});
    await new Promise(resolve => requestAnimationFrame(resolve));
  });
  await expect(page.getByRole('textbox', {name: 'Code'})).toHaveValue('');
  await expect(page.locator('output[data-test=completed]')).toHaveText('');
});
