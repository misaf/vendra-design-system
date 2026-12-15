import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createLaravelHttp} from '../src/platform/server/laravel-http.ts';
import {
  publicMediaPhoto,
  publicStorageUrl,
  servePublicMedia
} from '../src/platform/server/public-media.ts';

const apiBase = 'https://configured.example.test/store';
const storefrontOrigin = 'https://flowers.example.test';
const url = 'https://admin.internal/storage/2/media/rose.png';
const image = {
  _id: 14,
  mimeType: 'image/png',
  url,
  responsiveImages: {'webp 480': 'https://admin.internal/storage/2/media/rose.webp'}
};
const reference = {id: '/api/content/multimedia/14', type: 'Multimedia'};
const query = new URLSearchParams({owner: 'article', record: '21', media: '14'});

function article({active = true, media = image, attached = true, id = 21} = {}) {
  return {
    data: {
      attributes: {_id: id, active},
      relationships: {multimedia: {data: attached ? [reference] : []}}
    },
    included: [{...reference, attributes: media}]
  };
}

function backend(handle) {
  return createLaravelHttp({
    base: apiBase,
    storefrontOrigin,
    fetch: async (target, options) => {
      assert.equal(target.href, apiBase + '/api/content/blog-posts/21?include=multimedia');
      assert.equal(options.headers.get('Origin'), storefrontOrigin);
      assert.equal(options.headers.get('Accept'), 'application/vnd.api+json');
      assert.equal(options.cache, 'no-store');
      return handle();
    }
  });
}

test('produces same-origin original and variant URLs with a bundled fallback', () => {
  const photo = publicMediaPhoto('article', 21, image, {apiBase, alt: 'Rose'});
  assert.equal(photo.src, '/api/storefront-media/?owner=article&record=21&media=14');
  assert.match(photo.sources[0].srcSet, /&variant=webp%20480 480w$/);
  assert.equal(photo.alt, 'Rose');
  assert.equal(photo.fallbackSrc, '/assets/placeholder.svg');
  assert.ok(!JSON.stringify(photo).includes('admin.internal'));
});

test('fetches the eligible variant from the configured Laravel backend', async () => {
  const check = new URLSearchParams(query);
  check.set('variant', 'webp 480');
  const response = await servePublicMedia(
    backend(() => Response.json(article())),
    apiBase,
    check,
    async (url, options) => {
      assert.equal(url.href, 'https://configured.example.test/storage/2/media/rose.webp');
      assert.equal(options.redirect, 'error');
      assert.equal(options.credentials, 'omit');
      return new Response('fixture', {headers: {'Content-Type': 'image/webp'}});
    }
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Content-Type'), 'image/webp');
  assert.equal(response.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(await response.text(), 'fixture');
});

test('rejects unpublished, unattached, other-tenant, and mismatched records before fetching bytes', async () => {
  for (const result of [
    Response.json(article({active: false})),
    Response.json(article({attached: false})),
    Response.json(article({id: 55})),
    Response.json(article({media: {...image, _id: 15}})),
    Response.json({}, {status: 404})
  ]) {
    const response = await servePublicMedia(
      backend(() => result),
      apiBase,
      query,
      () => assert.fail('Unexpected media request')
    );
    assert.equal(response.status, 404);
  }
});

test('rejects non-storage paths and non-raster responses and handles lost files', async () => {
  assert.equal(publicStorageUrl(apiBase, 'https://admin.internal/api/customer/media/14'), null);
  assert.equal(publicStorageUrl(apiBase, '/storage/file%2Fname'), null);
  const http = backend(() => Response.json(article()));
  for (const upstream of [
    new Response(null, {status: 404}),
    new Response('<svg/>', {headers: {'Content-Type': 'image/svg+xml'}}),
    new Response('x', {headers: {'Content-Type': 'image/png', 'Content-Length': '30000000'}})
  ]) {
    const response = await servePublicMedia(http, apiBase, query, async () => upstream);
    assert.equal(response.status, 404);
  }
});
