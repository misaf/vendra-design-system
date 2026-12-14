import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  vfAccountLoad,
  vfAccountLocale,
  vfAccountLogin,
  vfAccountPhone,
  vfAccountSave,
  vfAccountSignOut,
  vfNormalizeReminder,
  vfReminderNext
} from './account-data.js';
import {createAccountEditorActions} from './account/account-editor-actions.js';
import {vfWalletChange} from './wallet.js';

test('legacy reminder dates normalize to Gregorian month and day', () => {
  const reminder = vfNormalizeReminder({date: '2026-02-14', occ: 'birthday'});
  assert.equal(reminder.cal, 'g');
  assert.equal(reminder.m, 2);
  assert.equal(reminder.d, 14);
});

test('a fixed occasion uses its own date over the saved selection', () => {
  const next = vfReminderNext({occ: 'valentine', cal: 'j', m: 1, d: 1}, new Date(2026, 1, 13));
  assert.equal(next.days, 1);
});

function installBrowserStorage(t) {
  const storage = () => {
    const data = new Map();
    return {
      getItem: key => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, String(value)),
      removeItem: key => data.delete(key),
      key: index => [...data.keys()][index] ?? null,
      get length() {
        return data.size;
      }
    };
  };
  const browser = {window: {}, localStorage: storage(), sessionStorage: storage()};
  for (const [name, value] of Object.entries(browser)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, {value, configurable: true});
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
  }
  return browser;
}

for (const lang of ['en', 'fa']) {
  test(`account edits preserve newer wallet, profile, address and reminder data (${lang})`, t => {
    installBrowserStorage(t);
    const phone = '09120000000';
    const initial = vfAccountLogin(phone, lang);
    const {saveProfile, toggleReminder} = createAccountEditorActions({
      phone,
      lang,
      profile: {...initial.profile, name: 'New name'},
      profileChanges: {name: 'New name'},
      editor: {saved: 'Saved'},
      update() {}
    });

    vfWalletChange(phone, 1_000_000, {kind: 'topup'});
    const external = vfAccountLoad(phone, lang);
    external.profile.email = 'newer@example.com';
    external.addresses.push({...external.addresses[0], id: 'new-address', isDefault: false});
    assert.equal(vfAccountSave(phone, external), true);

    saveProfile();
    const saved = vfAccountLoad(phone, lang);
    assert.deepEqual(saved.profile, {...external.profile, name: 'New name'});
    assert.deepEqual(saved.addresses, external.addresses);
    assert.equal(saved.wallet.balance, initial.wallet.balance + 1_000_000);
    assert.deepEqual(saved.wallet, external.wallet);

    const reminder = saved.reminders[0];
    saved.reminders.push({...reminder, id: 'new-reminder'});
    assert.equal(vfAccountSave(phone, saved), true);
    toggleReminder(reminder.id, false);
    const updated = vfAccountLoad(phone, lang);
    assert.deepEqual(updated.reminders, [{...reminder, on: false}, ...saved.reminders.slice(1)]);
    assert.deepEqual(updated.wallet, saved.wallet);
  });
}

test('demo account login normalizes phone numbers and remembers each customer’s locale', t => {
  installBrowserStorage(t);
  vfAccountLogin('۰۹۱۲۳۴۵۶۷۸۹', 'fa');
  assert.equal(vfAccountPhone(), '09123456789');
  assert.equal(vfAccountLocale(), 'fa');
  const first = vfAccountLoad('09123456789');
  first.profile.name = 'Demo A';
  assert.equal(vfAccountSave('09123456789', first), true);

  vfAccountLogin('09999999999', 'en');
  assert.equal(vfAccountLoad('09999999999').profile.name, '');
  assert.equal(vfAccountLocale(), 'en');

  vfAccountLogin('09123456789', 'en');
  assert.equal(vfAccountLocale(), 'fa');
  assert.equal(vfAccountLoad('09123456789').profile.name, 'Demo A');
  vfAccountLogin('+98 912 345 6789', 'en');
  assert.equal(vfAccountPhone(), '09123456789');
  assert.equal(vfAccountLoad('0098 912 345 6789').profile.name, 'Demo A');
});

test('sign-out removes stored customer data and keeps guest payment and device settings', t => {
  const {localStorage, sessionStorage} = installBrowserStorage(t);
  vfAccountLogin('0912 000 0000', 'en');
  vfAccountSave('09121112233', {profile: {}, addresses: [], reminders: []});
  localStorage.setItem('vf-newsletter', 'customer@example.com');
  localStorage.setItem('vendra-saved-map', '{"VF-7K2M4Q":7}');
  localStorage.setItem('vendra-saved-item-ids', '{"VF-7K2M4Q":701}');
  localStorage.setItem('vendra-saved-map-owner', '09120000000');
  localStorage.setItem('vf-consent', 'essential');
  localStorage.setItem('vendra-recently-viewed', '["VF-7K2M4Q"]');
  sessionStorage.setItem('vf-online-payment:09120000000', '{"id":"VN-PRIVATE"}');
  sessionStorage.setItem('vf-online-payment:09121112233', '{"id":"VN-SECOND"}');
  sessionStorage.setItem('vf-online-payment:guest', '{"id":"VN-GUEST"}');
  assert.ok(localStorage.getItem('vf-account:09120000000'));
  assert.ok(localStorage.getItem('vf-account:09121112233'));

  vfAccountSignOut();

  assert.equal(vfAccountPhone(), '');
  assert.equal(localStorage.length, 2);
  assert.equal(localStorage.getItem('vf-consent'), 'essential');
  assert.equal(localStorage.getItem('vendra-recently-viewed'), '["VF-7K2M4Q"]');
  assert.equal(sessionStorage.length, 1);
  assert.equal(sessionStorage.getItem('vf-online-payment:guest'), '{"id":"VN-GUEST"}');
});

test('a blocked wallet write cannot report a top-up or change the balance', t => {
  const {localStorage} = installBrowserStorage(t);
  const phone = '09120000000';
  vfAccountLogin(phone, 'en');
  const previous = vfAccountLoad(phone).wallet;
  t.mock.method(localStorage, 'setItem', () => {
    throw new Error('Storage unavailable');
  });
  assert.equal(vfWalletChange(phone, 100000, {kind: 'topup'}), null);
  assert.deepEqual(vfAccountLoad(phone).wallet, previous);
});

test('removing a primary address promotes the next saved address', t => {
  installBrowserStorage(t);
  const phone = '09125649438';
  const account = vfAccountLogin(phone, 'en');
  const [first, second] = account.addresses;
  const focus = t.mock.fn();
  const editor = createAccountEditorActions({phone, lang: 'en', editor: {}, update() {}, focus});

  editor.makeDefaultAddress(second.id);
  assert.deepEqual(
    vfAccountLoad(phone)
      .addresses.filter(address => address.isDefault)
      .map(address => address.id),
    [second.id]
  );
  editor.removeAddress(second.id);
  assert.deepEqual(vfAccountLoad(phone).addresses, [{...first, isDefault: true}]);
  assert.deepEqual(focus.mock.calls[0].arguments, ['vf-add-address']);
});
