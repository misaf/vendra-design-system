import assert from 'node:assert/strict';
import test from 'node:test';
import {VF_EMAIL} from '../src/communications/templates/email/email-templates.js';
import {VF_NOTIFY} from '../src/communications/templates/notifications.js';

const vars = {
  first: 'Demo',
  id: 'VN-123',
  date: '24 October',
  slot: '10:00',
  amount: '2000000',
  items: [{code: 'VF-7K2M4Q', qty: 2}, {code: 'VF-3HX9TP'}],
  recipient: 'Demo',
  link: 'https://example.test/order',
  remLink: 'https://example.test/reminder',
  wa: 'https://example.test/contact',
  time: '12:00',
  name: 'Demo',
  occasion: 'Birthday',
  assetBase: 'https://example.test/assets',
  unsubLink: 'https://example.test/unsubscribe'
};

for (const lang of ['en', 'fa']) {
  test(`Notification templates render localized SMS and WhatsApp messages in ${lang}`, () => {
    const customer = {preferredLocale: lang};
    for (const event of VF_NOTIFY.events) {
      const rendered = VF_NOTIFY.render(
        typeof event === 'string' ? event : event.id,
        customer,
        vars
      );
      assert.equal(rendered.lang, lang);
      assert.ok(rendered.sms.parts >= 1);
      assert.ok(!rendered.text.includes('{'));
    }
    for (const event of ['received', 'ready', 'onway'])
      for (const channel of ['sms', 'wa']) {
        const rendered = VF_NOTIFY.render(event, customer, vars, channel);
        assert.ok(rendered.text.includes('VF-7K2M4Q'), event + ' names the product codes');
        if (channel === 'sms') assert.ok(rendered.sms.parts <= 2, event + ' fits 2 SMS parts');
      }
    assert.equal(
      VF_NOTIFY.itemsText([{code: 'VF-7K2M4Q', qty: 2}, 'VF-3HX9TP'], lang),
      lang === 'fa' ? 'VF-7K2M4Q ×۲، VF-3HX9TP' : 'VF-7K2M4Q x2, VF-3HX9TP'
    );
    assert.equal(
      VF_NOTIFY.itemsText(['A', 'B', 'C', 'D'], lang),
      lang === 'fa' ? 'A، B و ۲ مورد دیگر' : 'A, B +2 more'
    );
  });

  test(`Email templates render localized messages with both themes in ${lang}`, () => {
    const customer = {preferredLocale: lang};
    for (const event of VF_EMAIL.events)
      for (const theme of ['default', 'clay']) {
        const rendered = VF_EMAIL.render(event, customer, {...vars, theme});
        assert.equal(rendered.lang, lang);
        assert.ok(rendered.html.includes('<table'));
        assert.ok(rendered.html.includes(VF_EMAIL.themes[theme].gold));
      }
  });
}
