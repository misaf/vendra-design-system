import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {createServer as createHttpsServer} from 'node:https';
import {serveCustomerBag} from './customer-bag-fixture.mjs';

const retried = new Set();
const writes = [];
const categories = [
  {id: 43, slug: {en: 'empty', fa: 'خالی'}, name: {en: 'Empty', fa: 'خالی'}},
  {id: 44, slug: {en: 'hidden', fa: 'پنهان'}, name: {en: 'Hidden', fa: 'پنهان'}, active: false},
  {id: 45, slug: {en: 'large', fa: 'بزرگ'}, name: {en: 'Large garden', fa: 'باغ بزرگ'}},
  {id: 42, slug: {en: 'garden', fa: 'گل‌های-باغی'}, name: {en: 'Garden', fa: 'گل‌های باغی'}}
].map(({id, ...attributes}) => ({
  type: 'ProductCategory',
  id: '/api/catalog/product-categories/' + id,
  attributes: {...attributes, _id: id},
  relationships: {
    multimedia: {
      data: id === 42 ? [{type: 'Multimedia', id: '/api/content/multimedia/62'}] : []
    }
  }
}));
const mediaReference = id => ({type: 'Multimedia', id: '/api/content/multimedia/' + id});
const adminOrigin = 'https://private-admin.invalid';
const media = new Map(
  [
    {id: 61, name: 'journal', alt: {en: 'Garden roses cover', fa: 'تصویر رزهای باغ'}},
    {id: 62, name: 'category'},
    {id: 63, name: 'product', responsiveImages: {480: adminOrigin + '/storage/product-480.png'}},
    {id: 64, name: 'missing-file'}
  ].map(({id, name, ...attrs}) => [
    id,
    {...attrs, id, url: adminOrigin + '/storage/' + name + '.png', mimeType: 'image/png'}
  ])
);
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGO40TgTAAQnAfMpLRc3AAAAAElFTkSuQmCC',
  'base64'
);
const mediaResource = id => {
  const {id: _id, ...attributes} = media.get(id);
  return {...mediaReference(id), attributes: {...attributes, _id}};
};
const inline = (src, alt) => ({type: 'image', attrs: {src, alt}});
const price = {
  '@id': '/api/catalog/product-prices/201',
  id: 201,
  amount: 240000,
  minorAmount: 240000,
  currency: 'IRT'
};
const product = {
  name: {en: 'Garden roses', fa: 'رزهای باغی'},
  description: {en: 'A bouquet of fresh roses.', fa: 'دسته‌گلی از رزهای تازه.'},
  inStock: true
};

const document = (...paragraphs) => ({
  type: 'doc',
  content: paragraphs.map(parts => ({
    type: 'paragraph',
    content: parts.map(text => ({type: 'text', text}))
  }))
});

const richDescription = {
  en: document(['Cut fresh ', 'each morning.'], ['Arrange in a clean vase.']),
  fa: document(['هر صبح ', 'تازه چیده می‌شوند.'], ['در گلدان تمیز بچینید.'])
};

const richProductMedia = [63, 64];
const richProduct = {
  ...product,
  id: 71,
  description: richDescription,
  token: 'RICH',
  quantity: 4,
  stockThreshold: 2,
  productCategory: {id: 42, type: 'ProductCategory', label: 'Garden'},
  multimedia: richProductMedia.map(id => mediaReference(id).id),
  latestProductPrice: {amount: 99, currency: 'USD'},
  effectiveProductPrice: price['@id']
};

const post = {
  id: 21,
  active: true,
  createdAt: '2026-09-28T15:00:00Z',
  slug: {en: 'garden-notes', fa: 'یادداشت‌های-باغ'},
  name: {en: 'Notes from the garden', fa: 'یادداشت‌هایی از باغ'},
  description: {
    en: {
      type: 'doc',
      content: [
        ...document(['Fresh notes from our tenant garden.']).content,
        {type: 'heading', content: [{type: 'text', text: 'Choosing a vase'}]},
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Contact the shop',
              marks: [{type: 'link', attrs: {href: '/en/contact/'}}]
            },
            {
              type: 'text',
              text: ' unsafe link',
              marks: [{type: 'link', attrs: {href: 'javascript:alert(1)'}}]
            }
          ]
        },
        {
          type: 'orderedList',
          content: [{type: 'listItem', content: document(['Rinse the vase.']).content}]
        },
        {
          type: 'blockquote',
          content: [
            ...document(['Change the water daily.']).content,
            {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: 'Contact us',
                  marks: [{type: 'link', attrs: {href: '/en/contact/'}}]
                }
              ]
            }
          ]
        },
        inline('/api/content/multimedia/61', 'Roses in the article'),
        inline(adminOrigin + '/storage/unrelated.png', 'Unattached image')
      ]
    },
    fa: {
      type: 'doc',
      content: [
        ...document(['یادداشت‌های تازه از باغ فروشگاه.']).content,
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'تماس با فروشگاه',
              marks: [{type: 'link', attrs: {href: '/fa/contact/'}}]
            }
          ]
        },
        inline(adminOrigin + '/storage/journal.png', 'رزهای داخل مقاله')
      ]
    }
  },
  multimedia: [
    '/api/content/multimedia/60',
    {url: '/unused.mp4', mimeType: 'video/mp4'},
    '/api/content/multimedia/61'
  ]
};
const draft = {
  id: 22,
  slug: {en: 'unpublished', fa: 'منتشرنشده'},
  name: {en: 'Unpublished article', fa: 'مطلب منتشرنشده'},
  active: false
};
const englishOnlyPost = {
  ...post,
  id: 23,
  slug: {en: 'english-only'},
  name: {en: 'An English-only article'},
  description: {en: 'A story without a Persian translation.'},
  multimedia: []
};
const morePosts = [
  ['Seedlings', 'نهال‌ها'],
  ['Spring flowers', 'گل‌های بهاری'],
  ['Garden paths', 'مسیرهای باغ']
].map(([en, fa], index) => ({
  id: 24 + index,
  active: true,
  slug: {en: en.toLowerCase().replace(' ', '-'), fa: fa.replace(' ', '-')},
  name: {en, fa},
  description: {en, fa}
}));
const faqCategories = [
  {id: 12, position: 2, active: true, name: {en: 'Care', fa: 'نگهداری'}},
  {id: 13, position: 0, active: false, name: {en: 'Hidden category', fa: 'دستهٔ پنهان'}},
  {id: 11, position: 1, active: true, name: {en: 'Orders', fa: 'سفارش‌ها'}}
];
const faqQuestions = [
  {
    id: 1,
    position: 2,
    category: 11,
    name: {en: 'Can I add a card?', fa: 'می‌توانم کارت اضافه کنم؟'}
  },
  {
    id: 2,
    position: 1,
    category: 11,
    name: {en: 'Can I order in advance?', fa: 'می‌توانم از قبل سفارش بدهم؟'}
  },
  {
    id: 3,
    position: 1,
    category: 12,
    name: {en: 'How do I care for roses?', fa: 'چگونه از رزها نگهداری کنم؟'}
  },
  {
    id: 4,
    position: 0,
    category: 11,
    name: {en: 'Inactive question', fa: 'پرسش غیرفعال'},
    active: false
  },
  {
    id: 5,
    position: 0,
    category: 13,
    name: {en: 'Question in hidden category', fa: 'پرسش دستهٔ پنهان'}
  }
];
let faqMode = 'published';

let journalMode = 'published';
let otherTenantJournalReads = 0;
const subscribers = new Set(['existing-en@example.com', 'existing-fa@example.com']);

async function subscribe(request, response) {
  const locale = request.headers['accept-language'];
  if (
    request.headers.origin !== 'https://florist.example.test' ||
    (locale !== 'en' && locale !== 'fa') ||
    request.headers.accept !== 'application/ld+json' ||
    request.headers['content-type'] !== 'application/json' ||
    request.headers.authorization ||
    request.headers.cookie
  ) {
    response.writeHead(400).end();
    return;
  }
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const body = JSON.parse(Buffer.concat(chunks).toString());
  if (body.name !== null || Object.keys(body).length !== 2) {
    response.writeHead(400).end();
    return;
  }
  const email = body.email.trim().toLowerCase();
  if (email === `outage-${locale}@example.com`) return response.writeHead(503).end();
  if (email === `limited-${locale}@example.com`) return response.writeHead(429).end();
  if (email === `unexpected-${locale}@example.com`) return response.writeHead(200).end('{}');
  if (email === `invalid..-${locale}@example.com`)
    return response
      .writeHead(422, {'Content-Type': 'application/ld+json'})
      .end(JSON.stringify({violations: [{propertyPath: 'email', message: 'Backend wording'}]}));
  if (email !== `new-${locale}@example.com` && !subscribers.has(email))
    return response.writeHead(400).end();
  subscribers.add(email);
  return response.writeHead(204).end();
}

let lostInquiryKey;

async function receiveInquiry(request, response) {
  const locale = request.headers['accept-language'];
  const key = request.headers['idempotency-key'];
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const body = JSON.parse(Buffer.concat(chunks).toString());
  if (
    request.headers.origin !== 'https://florist.example.test' ||
    request.headers.accept !== 'application/ld+json' ||
    request.headers['content-type'] !== 'application/json' ||
    request.headers.authorization ||
    request.headers.cookie ||
    !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(key ?? '') ||
    (locale !== 'en' && locale !== 'fa') ||
    body.preferredLocale !== locale ||
    body.name !== 'Staging fixture' ||
    body.email !== 'contact-fixture@example.com' ||
    body.phone !== null ||
    Object.keys(body).length !== 5
  )
    return response.writeHead(400).end();
  if (body.message === 'Invalid') return response.writeHead(422).end();
  if (body.message === 'Limited') return response.writeHead(429).end();
  if (body.message === 'Outage') return response.writeHead(503).end();
  if (body.message === 'Unexpected success') return response.writeHead(200).end('{}');
  if (body.message === 'Fixture inquiry') return response.writeHead(204).end();
  if (body.message === 'Inquiry with lost response') {
    lostInquiryKey ??= key;
    return response.writeHead(lostInquiryKey === key ? 204 : 409).end();
  }
  return response.writeHead(400).end();
}

async function handle(request, response) {
  const url = new URL(request.url, 'http://127.0.0.1');
  if (
    request.socket.encrypted &&
    ([
      '/store/api/customers/session/restore',
      '/store/api/customers/session',
      '/store/api/customers/session/bff',
      '/store/api/sales/orders',
      '/store/api/storefront/bag',
      '/store/api/storefront/checkout/review',
      '/store/api/storefront/checkout',
      '/store/api/customers/wishlists'
    ].includes(url.pathname) ||
      url.pathname.startsWith('/store/api/customers/saved-items') ||
      url.pathname.startsWith('/store/api/sales/orders/'))
  )
    return serveCustomerBag(request, response, url.pathname, process.env.VF_BFF_SECRET);
  if (request.method === 'POST' && url.pathname === '/store/api/marketing/newsletter-subscriptions')
    return subscribe(request, response);
  if (request.method === 'POST' && url.pathname === '/store/api/support/inquiries')
    return receiveInquiry(request, response);
  if (request.method !== 'GET') {
    writes.push({method: request.method, path: url.pathname});
    response.writeHead(405);
    return response.end();
  }
  if (url.pathname === '/') return response.end('Catalog fixture ready');
  if (url.pathname === '/faq-mode') {
    faqMode = url.searchParams.get('mode') ?? 'published';
    return response.end(faqMode);
  }
  if (url.pathname === '/journal-mode') {
    journalMode = url.searchParams.get('mode') ?? 'published';
    return response.end(journalMode);
  }
  if (url.pathname === '/other-tenant-journal-reads')
    return response.end(String(otherTenantJournalReads));
  if (url.pathname === '/writes') return response.end(JSON.stringify(writes));
  if (
    ['journal.png', 'category.png', 'product.png', 'product-480.png'].some(
      name => url.pathname === '/storage/' + name
    )
  ) {
    if (request.headers.authorization || request.headers.cookie)
      return response.writeHead(400).end();
    return response.writeHead(200, {'Content-Type': 'image/png'}).end(png);
  }
  if (url.pathname === '/storage/missing-file.png') return response.writeHead(404).end();
  const token = url.searchParams.get('token');
  const locale = request.headers['accept-language'];
  const tokenLocale = /-(en|fa)(?:-|$)/.exec(token)?.[1];
  const categoryCollection = url.pathname === '/store/api/catalog/product-categories';
  const resourceDetail =
    /\/api\/(?:catalog\/(?:products|product-categories)|content\/blog-posts)\/(\d+)$/.exec(
      url.pathname
    );
  const productRecord = /^\/store\/api\/catalog\/products\/(\d+)$/.exec(url.pathname);
  const productLookup = productRecord && !url.searchParams.has('include');
  const featuredCollection = url.pathname === '/store/api/catalog/featured-products';
  const productCollection =
    (url.pathname === '/store/api/catalog/products' || featuredCollection) && !token;
  const accept =
    categoryCollection || productCollection || (resourceDetail && !productLookup)
      ? 'application/vnd.api+json'
      : 'application/ld+json';
  if (
    ![
      'https://florist.example.test',
      'https://rosehouse.example.test',
      'https://empty.example.test'
    ].includes(request.headers.origin) ||
    (!resourceDetail && locale !== 'en' && locale !== 'fa') ||
    (tokenLocale && tokenLocale !== locale) ||
    request.headers.accept !== accept
  ) {
    console.error(`Unexpected catalog request headers for ${request.url}: %j`, {
      origin: request.headers.origin,
      locale,
      accept: request.headers.accept
    });
    response.writeHead(400);
    return response.end();
  }

  const jsonLd = data => {
    response.writeHead(200, {'Content-Type': 'application/ld+json'});
    response.end(JSON.stringify(data));
  };
  if (/^\/store\/api\/content\/(faqs|faq-categories)$/.test(url.pathname)) {
    const categories = url.pathname.endsWith('/faq-categories');
    const pageTwo = url.searchParams.get('page') === '2';
    if (faqMode === 'unavailable' && categories && pageTwo) return response.writeHead(503).end();
    if (faqMode === 'empty') return jsonLd({member: []});

    const secondTenant = request.headers.origin === 'https://rosehouse.example.test';
    const records = categories
      ? faqCategories
      : secondTenant
        ? [
            {
              id: 2,
              position: 1,
              category: 11,
              name: {en: 'Rose House question', fa: 'پرسش خانهٔ رز'}
            }
          ]
        : faqQuestions;
    const localizedName = record => ({[locale]: record.name[locale]});
    const members = records.map(record => ({
      id: record.id,
      position: record.position,
      active: record.active ?? true,
      name: localizedName(record),
      ...(categories
        ? {}
        : {
            faqCategory: {id: record.category, label: 'Reference label'},
            description: {
              [locale]: {
                type: 'doc',
                content: [
                  {
                    type: 'paragraph',
                    content: [
                      {type: 'text', text: locale === 'fa' ? 'بله، می‌توانید.' : 'Yes, you can.'},
                      ...(record.id === 1
                        ? [
                            {
                              type: 'text',
                              text: locale === 'fa' ? ' تماس' : ' Contact',
                              marks: [{type: 'link', attrs: {href: '/' + locale + '/contact/'}}]
                            }
                          ]
                        : [])
                    ]
                  },
                  {type: 'image', attrs: {src: adminOrigin + '/storage/faq.png'}}
                ]
              }
            }
          })
    }));
    return pageTwo
      ? jsonLd({'hydra:member': members.slice(1)})
      : jsonLd({member: members.slice(0, 1), view: {next: '?page=2'}});
  }
  if (productLookup) {
    if (productRecord[1] === '998') return response.writeHead(503).end();
    if (Number(productRecord[1]) !== richProduct.id) return response.writeHead(404).end();
    return jsonLd(richProduct);
  }
  if (resourceDetail) {
    if (url.searchParams.get('include') !== 'multimedia') return response.writeHead(400).end();
    const id = Number(resourceDetail[1]);
    const records = {
      21: {active: true, images: [61]},
      22: {active: false, images: [61]},
      42: {active: true, images: [62]},
      44: {active: false, images: [62]},
      71: {images: [63, 64]}
    };
    const record = records[id];
    if (!record) return response.writeHead(404).end();
    response.writeHead(200, {'Content-Type': accept});
    return response.end(
      JSON.stringify({
        data: {
          attributes: {_id: id, active: record.active},
          relationships: {multimedia: {data: record.images.map(mediaReference)}}
        },
        included: record.images.map(mediaResource)
      })
    );
  }
  if (url.pathname === '/store/api/content/multimedia/61') return jsonLd(media.get(61));
  if (url.pathname === '/store/api/content/blog-posts') {
    if (url.searchParams.get('active') !== '1') return response.writeHead(422).end();
    const slug = url.searchParams.get('slug');
    const preview = url.searchParams.get('itemsPerPage') === '3';
    const page = url.searchParams.get('page');
    if (request.headers.origin === 'https://rosehouse.example.test') {
      otherTenantJournalReads++;
      return jsonLd({member: [{...post, name: {en: 'Rose House journal', fa: 'دفترچهٔ خانهٔ رز'}}]});
    }
    if (slug === 'unavailable' || journalMode === 'unavailable') {
      response.writeHead(503);
      return response.end();
    }
    if (!slug && journalMode === 'empty') return jsonLd({member: []});
    const posts = [post, englishOnlyPost, ...morePosts].map(article => ({
      ...article,
      blogPostCategory: {id: 5, label: locale === 'fa' ? 'باغبانی' : 'Gardening'}
    }));
    if (slug)
      return jsonLd({member: [...posts, draft].filter(article => article.slug[locale] === slug)});
    if (preview) {
      if (page && page !== '2') return response.writeHead(400).end();
      return page === '2'
        ? jsonLd({
            'hydra:member': posts.slice(3),
            'hydra:view': {'hydra:next': '?page=3'}
          })
        : jsonLd({member: posts.slice(0, 3), view: {next: '?page=2'}});
    }
    if (page === '2') return jsonLd({'hydra:member': posts.slice(2)});
    return jsonLd({member: [draft, ...posts.slice(0, 2)], view: {next: '?active=0&page=2'}});
  }
  if (url.pathname === '/store' + price['@id']) return jsonLd(price);
  if (url.pathname === '/store/api/storefront/settings') {
    return jsonLd({
      id: 'current',
      trustSeals:
        request.headers.origin !== 'https://florist.example.test'
          ? []
          : [
              {
                kind: 'enamad',
                verificationUrl: 'https://enamad.example.test/verify/rose',
                imageUrl: 'http://127.0.0.1:3035/storage/missing-file.png'
              }
            ]
    });
  }
  if (categoryCollection) {
    if (request.headers.origin === 'https://empty.example.test') {
      response.writeHead(200, {'Content-Type': accept});
      return response.end(JSON.stringify({data: []}));
    }
    const include = url.searchParams.get('include');
    if (include !== null && include !== 'multimedia') {
      response.writeHead(400);
      return response.end();
    }
    const secondPage = url.searchParams.get('page[page]') === '2';
    const document = secondPage
      ? {
          data: categories.slice(2),
          ...(include ? {included: [mediaResource(62)]} : {})
        }
      : {
          data: categories.slice(0, 2),
          links: {next: (include ? '?include=multimedia&' : '?') + 'page%5Bpage%5D=2'}
        };
    response.writeHead(200, {'Content-Type': accept});
    return response.end(JSON.stringify(document));
  }
  if (url.pathname !== '/store/api/catalog/products' && !featuredCollection) {
    response.writeHead(404);
    return response.end();
  }

  const soldOut = {
    id: 72,
    quantity: 0,
    token: 'SOLD-OUT',
    name: {en: 'Pastel lilies', fa: 'سوسن‌های روشن'},
    productCategory: {id: 44, type: 'ProductCategory', label: 'Hidden'},
    inStock: false,
    latestProductPrice: {amount: 59, currency: 'USD'},
    effectiveProductPrice: {amount: 590000, minorAmount: 590000, currency: 'IRT'}
  };
  if (featuredCollection && request.headers.origin === 'https://empty.example.test') {
    response.writeHead(200, {'Content-Type': accept});
    return response.end(JSON.stringify({data: [], meta: {totalItems: 0}}));
  }
  if (featuredCollection && request.headers.origin === 'https://rosehouse.example.test') {
    response.writeHead(503);
    return response.end();
  }
  if (!token) {
    const category = url.searchParams.get('categoryId');
    const query = url.searchParams.get('search')?.toLowerCase();
    if (query === 'catalog-error') return response.writeHead(503).end();
    if (query === 'catalog-malformed') {
      response.writeHead(200, {'Content-Type': accept});
      return response.end(JSON.stringify({data: [], meta: {totalItems: -1}}));
    }
    const stock = url.searchParams.get('inStock') === '1';
    const listedProduct = {...richProduct, multimedia: richProductMedia};
    const sampleNames = [{en: 'Garden rose 1', fa: 'رز باغی 1'}, {en: '000028', fa: '000028'}, {}];
    const largeCatalog = Array.from({length: 765}, (_, i) => ({
      ...listedProduct,
      name: sampleNames[i] ?? {en: 'Garden rose ' + (i + 1), fa: 'رز باغی ' + (i + 1)},
      productCategory: {id: '45', type: 'ProductCategory', label: 'Large garden'},
      token: 'GARDEN-' + (i + 1),
      ...(i >= 24 && {
        effectiveProductPrice: {amount: 300000, minorAmount: 300000, currency: 'IRT'}
      })
    }));
    const byCategory = {42: [listedProduct], 45: largeCatalog};
    const member = featuredCollection
      ? [soldOut, listedProduct]
      : category
        ? (byCategory[category] ?? [])
        : [listedProduct, soldOut];
    const amount = item =>
      typeof item.effectiveProductPrice === 'string'
        ? price.minorAmount
        : item.effectiveProductPrice?.minorAmount;
    const minimum = url.searchParams.get('minPriceMinor');
    const maximum = url.searchParams.get('maxPriceMinor');
    const matches = member.filter(
      item =>
        (minimum === null || amount(item) >= Number(minimum)) &&
        (maximum === null || amount(item) <= Number(maximum)) &&
        (!stock || item.inStock) &&
        (!query ||
          [item.token, ...Object.values(item.name)].some(value =>
            value.toLowerCase().includes(query)
          ))
    );
    if (url.searchParams.get('sort[createdAt]') === 'desc') matches.reverse();
    const priceSort = url.searchParams.get('sort[price]');
    if (priceSort) {
      if (['sort[position]', 'sort[createdAt]', 'sort[id]'].some(key => url.searchParams.has(key)))
        return response.writeHead(422).end();
      matches.sort((a, b) => (amount(a) - amount(b)) * (priceSort === 'desc' ? -1 : 1));
    }
    const page = Number(url.searchParams.get('page[page]'));
    const size = Number(url.searchParams.get('page[itemsPerPage]'));
    if (
      !page ||
      ![1, 12].includes(size) ||
      url.searchParams.get('include') !== 'effectiveProductPrice,multimedia'
    )
      return response.writeHead(400).end();
    const included = [];
    const data = matches
      .slice((page - 1) * size, page * size)
      .map(
        (
          {
            id,
            effectiveProductPrice,
            latestProductPrice: _latestProductPrice,
            multimedia,
            ...attributes
          },
          index
        ) => {
          const currentPrice =
            typeof effectiveProductPrice === 'string' ? price : effectiveProductPrice;
          const priceReference = {type: 'ProductPrice', id: String(index)};
          const images = (multimedia ?? []).map(mediaReference);
          included.push({...priceReference, attributes: currentPrice});
          return {
            attributes: id === undefined ? attributes : {...attributes, _id: id},
            relationships: {
              effectiveProductPrice: {data: priceReference},
              multimedia: {data: images}
            }
          };
        }
      );
    response.writeHead(200, {'Content-Type': accept});
    if (data.some(product => product.relationships.multimedia.data.length)) {
      included.push(...richProductMedia.map(mediaResource));
    }
    return response.end(JSON.stringify({data, included, meta: {totalItems: matches.length}}));
  }
  if (token === soldOut.token) return jsonLd({member: [soldOut]});
  if (token === richProduct.token) return jsonLd({member: [richProduct]});

  const failure = /^(ERROR|TIMEOUT)-(en|fa)-\d+-\d+$/.exec(token)?.[1];
  if (failure && !retried.has(token)) {
    retried.add(token);
    if (failure === 'TIMEOUT') return; // Wait for the storefront's deadline to close the request.
    response.writeHead(503);
    return response.end();
  }

  const priced = token === `PRICED-${locale}`;
  const unpriced = token === `UNPRICED-${locale}`;
  const englishOnly = token === `ENGLISH-ONLY-${locale}`;
  if (priced && !url.searchParams.has('page')) {
    const next = '?' + new URLSearchParams({token, page: '2'});
    return jsonLd({member: [], view: {next}});
  }

  const member =
    priced || unpriced || englishOnly || failure
      ? [
          {
            ...product,
            ...(englishOnly && {description: {en: richDescription.en}}),
            ...(unpriced && {id: 73, quantity: 4}),
            token,
            latestProductPrice: {amount: 99, currency: 'USD'},
            effectiveProductPrice: unpriced ? null : price['@id']
          }
        ]
      : [];
  return jsonLd({member});
}

createServer(handle).listen(Number(process.argv[2]), '127.0.0.1');
if (process.env.VF_FIXTURE_TLS_CERT) {
  createHttpsServer(
    {
      cert: readFileSync(process.env.VF_FIXTURE_TLS_CERT),
      key: readFileSync(process.env.VF_FIXTURE_TLS_KEY)
    },
    handle
  ).listen(Number(process.argv[3]), '127.0.0.1');
}
