import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  contentComposition,
  unsupportedPublicContent
} from '../src/storefront/content/content-composition.ts';
import {publicContentLink} from '../src/storefront/content/content-links.ts';
import {readInlineContent} from '../src/storefront/content/laravel/inline-content.ts';
import {publicInquiry, sampleInquiry} from '../src/storefront/content/inquiry-action.ts';
import {
  publicJournal,
  publicArticle,
  journalDate,
  journalMetadata
} from '../src/storefront/content/journal/journal-model.ts';
import {sampleJournal, sampleArticle} from '../src/storefront/content/journal/sample-journal.js';

const story = {
  slug: 'garden',
  title: 'Garden',
  excerpt: 'Published text',
  category: {id: '3', label: 'Care'},
  createdAt: '2026-09-28T15:00:00Z'
};
const input = {name: 'Guest', email: 'guest@example.test', phone: null, message: 'A message'};

test('provider selection preserves missing, empty, unsupported and failed reads without sample fallback', () => {
  const sample = () => {
    throw new Error('Sample provider called');
  };
  for (const kind of ['missing', 'unavailable', 'unsupported'])
    assert.deepEqual(contentComposition({kind}, true, sample), {kind});
  assert.deepEqual(contentComposition(undefined, true, sample), {kind: 'unavailable'});
  assert.deepEqual(contentComposition({kind: 'found', value: []}, true, sample), {
    kind: 'found',
    value: []
  });
  assert.deepEqual(unsupportedPublicContent(), {kind: 'unsupported'});
  assert.equal(contentComposition(undefined, false, () => sampleJournal('en')).kind, 'found');
});

test('both journal adapters expose shared cards and articles with localized metadata', () => {
  for (const lang of ['en', 'fa']) {
    const settings = {languages: [lang], defaultLanguage: lang};
    const list = publicJournal([story], 'All', lang, settings);
    assert.deepEqual(list.categories, [{id: 'all', label: 'All'}, story.category]);
    assert.equal(list.stories[0].meta, journalMetadata(story, lang, settings));
    const article = publicArticle(
      {...story, slugs: {[lang]: 'garden'}, blocks: [{paragraph: true, value: 'Published text'}]},
      lang,
      settings
    );
    assert.equal(article.story.href, list.stories[0].href);
    assert.deepEqual(article.products, []);
    assert.equal(article.blocks[0].value, 'Published text');
    const demo = sampleJournal(lang, settings);
    assert.equal(demo.kind, 'found');
    assert.ok(demo.value.stories.every(card => card.title && card.href));
    assert.equal(sampleArticle(demo.value.stories[0].slug, lang, settings).kind, 'found');
  }
  assert.notEqual(journalDate(story.createdAt, 'en'), journalDate(story.createdAt, 'fa'));
  assert.equal(journalDate('invalid', 'en'), undefined);
  assert.equal(journalMetadata({...story, createdAt: undefined}, 'en'), 'Care');
  assert.equal(sampleArticle('missing', 'en').kind, 'missing');
});

test('published links accept explicit web URLs and safe rooted paths only', () => {
  assert.equal(publicContentLink('/en/contact/'), '/en/contact/');
  assert.equal(publicContentLink('https://example.test/guide'), 'https://example.test/guide');
  for (const href of [
    'javascript:alert(1)',
    'data:text/html,test',
    '//evil.test/',
    '/\\evil.test',
    'https://user:pass@example.test/',
    ' https://example.test/',
    'https://example.test/\n',
    'https://',
    ''
  ])
    assert.equal(publicContentLink(href), undefined);
});

test('linked blockquotes preserve paragraph boundaries without splitting inline text', () => {
  const quote = {
    type: 'blockquote',
    content: [
      {type: 'paragraph', content: [{type: 'text', text: 'First paragraph.'}]},
      {
        type: 'paragraph',
        content: [
          {type: 'text', text: 'Contact', marks: [{type: 'link', attrs: {href: '/en/contact/'}}]},
          {type: 'text', text: ' us'}
        ]
      }
    ]
  };
  const first = {text: 'First paragraph.'};
  const linked = {text: 'Contact', href: '/en/contact/'};
  const last = {text: ' us'};
  assert.deepEqual(readInlineContent(quote), [first, {text: ' '}, linked, last]);
  assert.deepEqual(readInlineContent(quote, true), [first, {text: '\n'}, linked, last]);
  assert.equal(
    readInlineContent(quote)
      .map(part => part.text)
      .join(''),
    'First paragraph. Contact us'
  );
});

test('public inquiry requires authoritative acceptance and preserves failure outcomes', async () => {
  for (const [status, kind] of [
    [204, 'accepted'],
    [422, 'rejected'],
    [429, 'rejected'],
    [200, 'rejected'],
    [502, 'rejected']
  ]) {
    const action = publicInquiry(async payload => {
      assert.deepEqual(payload, input);
      return status;
    });
    assert.deepEqual(action.required, {name: true, email: true, phoneOrEmail: false});
    const result = await action.submit(input);
    assert.equal(result.kind, kind);
    if (status === 429) assert.equal(result.limited, true);
  }
  assert.equal(
    (
      await publicInquiry(async () => {
        throw Error('timeout');
      }).submit(input)
    ).kind,
    'rejected'
  );
});

test('demo inquiry reports preview completion and injected fixture errors without submitting twice', async () => {
  let writes = 0;
  const fixture = {
    live: false,
    preferredLocale: () => 'fa',
    inquiry: async () => {
      writes++;
    }
  };
  assert.equal((await sampleInquiry(() => fixture, 'weddings').submit(input)).kind, 'preview');
  assert.equal(writes, 0);
  fixture.live = true;
  fixture.inquiry = async payload => {
    writes++;
    assert.deepEqual(payload, {...input, occasion: 'weddings', preferredLocale: 'fa'});
    throw Error('failed');
  };
  assert.equal((await sampleInquiry(() => fixture, 'weddings').submit(input)).kind, 'rejected');
  assert.equal(writes, 1);
  assert.equal((await sampleInquiry(() => null, 'contact').submit(input)).kind, 'unavailable');
});
