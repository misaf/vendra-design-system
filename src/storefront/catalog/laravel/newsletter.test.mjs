import assert from 'node:assert/strict';
import {test} from 'node:test';
import {subscribeToNewsletter} from './newsletter.js';

test('newsletter sign-ups send a nullable name to the marketing endpoint', async t => {
  const request = t.mock.fn(async () => null);
  const email = 'shirin@example.test';
  await subscribeToNewsletter(request, email);
  await subscribeToNewsletter(request, email, 'Shirin');
  assert.deepEqual(
    request.mock.calls.map(call => call.arguments),
    [
      ['POST', '/api/marketing/newsletter-subscriptions', {email, name: null}],
      ['POST', '/api/marketing/newsletter-subscriptions', {email, name: 'Shirin'}]
    ]
  );
});
