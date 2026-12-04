import assert from 'node:assert/strict';
import {test} from 'node:test';
import {submitInquiry} from './inquiries.js';

test('contact and wedding inquiries share the support endpoint and idempotency scope', async t => {
  const submit = t.mock.fn(async () => null);
  const contact = {name: 'Shirin', message: 'Hello', occasion: 'contact', preferredLocale: 'en'};
  const wedding = {...contact, message: 'Ceremony · 40 guests', occasion: 'weddings'};
  await submitInquiry(submit, contact);
  await submitInquiry(submit, wedding);
  assert.deepEqual(
    submit.mock.calls.map(call => call.arguments),
    [
      ['inquiry', '/api/support/inquiries', contact],
      ['inquiry', '/api/support/inquiries', wedding]
    ]
  );
});
