import {test, expect} from '@playwright/test';
import {openSite, scanAxe} from '../helpers.mjs';

test.describe('wallet history dates', () => {
  test.use({timezoneId: 'UTC'});
  const examples = [
    {lang: 'en', date: /^28 Sep(?:t)? 2026$/},
    {lang: 'fa', date: '۶ مهر ۱۴۰۵'}
  ];
  for (const {lang, date} of examples) {
    test(`show the selected calendar and digits (${lang})`, async ({page}) => {
      await openSite(page, 'account', lang, {tab: 'balance'});
      const recentEntry = page.locator('.vf-account-balance-history li').first();
      await expect(recentEntry.getByText(date, {exact: true})).toBeVisible();
    });
  }
});

test('the account maps saved addresses and the editor pins new ones', async ({page}) => {
  await openSite(page, 'account', 'en');
  await page.getByRole('tab', {name: 'Addresses'}).click();
  const map = page.getByRole('region', {name: 'Your saved addresses on the map'});
  await expect(map.locator('.leaflet-tooltip')).toHaveText(['Home', 'Office']);
  expect(await scanAxe(page)).toEqual([]);
  // A marker is a keyboard-reachable way into that address.
  await map.getByRole('button', {name: 'Edit Office'}).press('Enter');
  const dialog = page.getByRole('dialog', {name: 'Edit address'});
  await expect(dialog.locator('#vf-address-map-status')).toContainText('35.81620, 50.93910');
  await dialog.getByRole('button', {name: 'Cancel'}).click();
  // A new address needs a pin before it saves.
  await page.getByRole('button', {name: 'Add an address'}).click();
  await page.fill('#vf-address-label', 'Studio');
  await page.fill('#vf-address-line', '7 Talaghani St, unit 2');
  await page.fill('#vf-address-phone', '09121234567');
  await page.getByRole('dialog').getByRole('button', {name: 'Save'}).click();
  const pin = page.locator('#vf-address-map');
  await expect(pin).toBeFocused();
  await expect(pin).toHaveAccessibleDescription(/Place the pin on the address\./);
  expect(await scanAxe(page)).toEqual([]);
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#vf-address-map-status')).toHaveText(/Pin placed at/);
  await page.getByRole('dialog').getByRole('button', {name: 'Save'}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(map.locator('.leaflet-tooltip')).toHaveText(['Home', 'Office', 'Studio']);
});

test('the account lists saved products, shared with the saved page', async ({page}) => {
  await openSite(page, 'account', 'fa');
  await page.getByRole('tab', {name: 'ذخیره‌ها'}).click();
  const panel = page.getByRole('tabpanel');
  await expect(panel.locator('.ag-product')).toHaveCount(3);
  expect(await scanAxe(page)).toEqual([]);
  await panel.getByRole('button', {name: 'حذف از ذخیره‌ها'}).first().click();
  await expect(panel.locator('.ag-product')).toHaveCount(2);
  await openSite(page, 'saved', 'fa');
  await expect(page.locator('main .ag-product')).toHaveCount(2);
});

test('a guest can sign in from checkout and come back to it', async ({page}) => {
  await openSite(page, 'bag', 'en', {step: 'delivery'});
  await page.locator('.vf-bag-signin').getByRole('link', {name: 'Sign in'}).click();
  await expect(page).toHaveURL(/\/signin\/\?next=delivery/);
  await page.fill('#vf-phone', '09125649438');
  await page.locator('main').getByRole('button', {name: 'Send code'}).click();
  // The code is checked as soon as it is complete.
  await page.fill('#vf-code', '12345');
  await page.getByRole('link', {name: 'Back to checkout'}).click();
  await expect(page).toHaveURL(/step=delivery/);
  await expect(page.getByRole('group', {name: 'Send to a saved address'})).toBeVisible();
  await expect(page.locator('#vf-sender-phone')).toHaveValue('09125649438');
  await expect(page.locator('.vf-bag-signin')).toHaveCount(0);
});

for (const [lang, copy] of Object.entries({
  en: {
    send: 'Send code',
    newGuest: 'You’re signed in.',
    returning: 'Welcome back.',
    named: 'Welcome back, Dariush.',
    checkout: 'Welcome, Mina.',
    addName: 'Add your name'
  },
  fa: {
    send: 'ارسال کد',
    newGuest: 'وارد شدید.',
    returning: 'خوش برگشتید.',
    named: 'خوش برگشتید، Dariush.',
    checkout: 'خوش آمدید، Mina.',
    addName: 'افزودن نام'
  }
})) {
  const submitCode = async page => {
    await page.getByRole('main').getByRole('button', {name: copy.send}).click();
    await page.locator('#vf-code').fill('12345');
  };

  test(`sign-in greets new, returning and named customers (${lang})`, async ({page}) => {
    const phone = '09121112233';
    const heading = page.getByRole('main').getByRole('heading', {level: 1});
    const namePrompt = page.getByRole('link', {name: copy.addName});
    const signIn = async () => {
      await openSite(page, 'signin', lang);
      await page.locator('#vf-phone').fill(phone);
      await submitCode(page);
    };

    await signIn();
    await expect(heading).toHaveAccessibleName(copy.newGuest);
    await expect(namePrompt).toHaveAttribute('href', `/${lang}/account/?tab=profile`);

    await signIn();
    await expect(heading).toHaveAccessibleName(copy.returning);
    await expect(namePrompt).toBeVisible();
    await page.evaluate(phone => {
      const key = 'vf-account:' + phone;
      const account = JSON.parse(localStorage.getItem(key));
      account.profile.name = 'Dariush Kamali';
      localStorage.setItem(key, JSON.stringify(account));
    }, phone);

    await signIn();
    await expect(heading).toHaveAccessibleName(copy.named);
    await expect(namePrompt).toHaveCount(0);
  });

  test(`first sign-in welcomes the named checkout sender (${lang})`, async ({page}) => {
    await page.addInitScript(() => {
      sessionStorage.setItem(
        'vendra-template:/',
        JSON.stringify({
          lastOrder: {
            id: 'VN-GREETING',
            delivery: {sender: 'Mina Rad', senderPhone: '09124445566'}
          }
        })
      );
    });
    await openSite(page, 'signin', lang, {next: 'delivery'});
    await expect(page.locator('#vf-phone')).toHaveValue('09124445566');
    await submitCode(page);
    await expect(page.getByRole('main').getByRole('heading', {level: 1})).toHaveAccessibleName(
      copy.checkout
    );
    await expect(page.getByRole('link', {name: copy.addName})).toHaveCount(0);
  });
}

for (const [lang, copy] of Object.entries({
  en: {
    send: 'Send code',
    verify: 'Sign in',
    resend: 'Send a new code',
    wait: 'You can ask for a new code in 1:00.',
    resent: 'We sent a new code.'
  },
  fa: {
    send: 'ارسال کد',
    verify: 'ورود',
    resend: 'ارسال کد تازه',
    wait: 'تا ⁦۱:۰۰⁩ دیگر می‌توانید کد تازه بخواهید.',
    resent: 'کد تازه فرستادیم'
  }
})) {
  test(`a new code can be sent once the countdown ends (${lang})`, async ({page}) => {
    await page.clock.install();
    await openSite(page, 'signin', lang);
    await page.fill('#vf-phone', '09125649438');
    await page.locator('main').getByRole('button', {name: copy.send}).click();
    const main = page.locator('main');
    const resend = main.getByRole('button', {name: copy.resend, exact: true});
    await expect(main).toContainText(copy.wait);
    await expect(resend).toHaveCount(0);
    const code = page.locator('#vf-code');
    await code.fill('12');
    await main.getByRole('button', {name: copy.verify, exact: true}).click();
    await expect(page.locator('#vf-code-errors').getByRole('link')).toHaveCount(1);
    await page.clock.runFor(61000);
    await resend.click();
    await expect(page.getByRole('status').filter({hasText: copy.resent})).toBeVisible();
    await expect(code).toBeFocused();
    await expect(code).toHaveValue('');
    await expect(page.locator('#vf-code-errors').getByRole('link')).toHaveCount(0);
    await expect(main).toContainText(copy.wait);
    expect(await scanAxe(page)).toEqual([]);
  });
}

test('on Android the code fills itself from the SMS and signs in', async ({page}) => {
  // Chrome on Android hands over the code from an SMS ending "@<domain> #<code>" (Web OTP).
  await page.addInitScript(() => {
    window.OTPCredential = function OTPCredential() {};
    const asked = (window.__otpAsked = []);
    Object.defineProperty(navigator, 'credentials', {
      value: {
        get: options => {
          asked.push(options.otp.transport.join());
          return new Promise(resolve => setTimeout(() => resolve({code: '۱۲۳۴۵'}), 300));
        }
      }
    });
  });
  await openSite(page, 'signin', 'en');
  await page.fill('#vf-phone', '۰۹۱۲۵۶۴۹۴۳۸');
  await page.locator('main').getByRole('button', {name: 'Send code'}).click();
  // A fresh device has no stored account for this mobile, so it is a first sign-in.
  await expect(page.locator('main h1')).toContainText('signed in.');
  expect(await page.evaluate(() => window.__otpAsked)).toEqual(['sms']);
});

test('signing out leaves the account behind it', async ({page}) => {
  await openSite(page, 'account', 'en');
  await page.getByRole('button', {name: 'Sign out'}).click();
  await expect(page).toHaveURL(/^(?!.*\/account\/)/);
  expect(await page.evaluate(() => localStorage.getItem('vf-account-phone'))).toBeNull();
  // Back to the account, by link or by history, asks the customer to sign in again.
  await page.goBack();
  await expect(page).toHaveURL(/\/signin\//);
  await expect(page.locator('#vf-phone')).toBeVisible();
  await page.goto(page.url().replace('/signin/', '/account/'));
  await expect(page).toHaveURL(/\/signin\//);
  await expect(page.locator('#vf-phone')).toBeVisible();
});

test('profile edits are kept', async ({page}) => {
  await openSite(page, 'account', 'en');
  await page.getByRole('tab', {name: 'Profile'}).click();
  await page.fill('#vf-pname', 'Shirin A.');
  await expect(page.locator('#vf-pname')).toHaveValue('Shirin A.');
  await page.getByRole('button', {name: 'Save changes'}).click();
  await expect(page.getByRole('status').filter({hasText: 'Changes saved'})).toBeVisible();
  await page.reload();
  await page.getByRole('tab', {name: 'Profile'}).click();
  await expect(page.locator('#vf-pname')).toHaveValue('Shirin A.');
});

test('a sign-in problem shows above the field, and the field takes focus', async ({page}) => {
  await openSite(page, 'signin', 'en');
  await page.getByRole('button', {name: 'Send code'}).click();
  await expect(page.locator('#vf-phone')).toBeFocused();
  await expect(page.locator('#vf-signin-errors').getByRole('link')).toHaveCount(1);
  expect(await scanAxe(page)).toEqual([]);
});

test('the address editor lists every problem before it saves', async ({page}) => {
  await openSite(page, 'account', 'en');
  await page.getByRole('tab', {name: 'Addresses'}).click();
  await page.getByRole('button', {name: 'Add an address'}).click();
  await page.fill('#vf-address-phone', '');
  await page.getByRole('dialog').getByRole('button', {name: 'Save'}).click();
  const summary = page.locator('#vf-editor-errors');
  await expect(summary).toBeFocused();
  await expect(summary.getByRole('link')).toHaveCount(3);
  expect(await scanAxe(page)).toEqual([]);
  await summary.getByRole('link').nth(1).click();
  await expect(page.locator('#vf-address-line')).toBeFocused();
});
