import {createServer} from 'node:http';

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
const price = {'@id': '/api/catalog/product-prices/201', id: 201, amount: 240000, currency: 'IRT'};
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

const post = {
  id: 21,
  active: true,
  slug: {en: 'garden-notes', fa: 'یادداشت‌های-باغ'},
  name: {en: 'Notes from the garden', fa: 'یادداشت‌هایی از باغ'},
  description: {
    en: {
      type: 'doc',
      content: [
        ...document(['Fresh notes from our tenant garden.']).content,
        {type: 'heading', content: [{type: 'text', text: 'Choosing a vase'}]},
        {
          type: 'orderedList',
          content: [{type: 'listItem', content: document(['Rinse the vase.']).content}]
        },
        {type: 'blockquote', content: document(['Change the water daily.']).content}
      ]
    },
    fa: 'یادداشت‌های تازه از باغ فروشگاه.'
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
let journalMode = 'published';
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

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  if (request.method === 'POST' && url.pathname === '/store/api/marketing/newsletter-subscriptions')
    return subscribe(request, response);
  if (request.method !== 'GET') {
    writes.push({method: request.method, path: url.pathname});
    response.writeHead(405);
    return response.end();
  }
  if (url.pathname === '/') return response.end('Catalog fixture ready');
  if (url.pathname === '/journal-mode') {
    journalMode = url.searchParams.get('mode') ?? 'published';
    return response.end(journalMode);
  }
  if (url.pathname === '/writes') return response.end(JSON.stringify(writes));
  if (['/fixture-photo.svg', '/store/storage/category-photo.svg'].includes(url.pathname)) {
    response.writeHead(200, {'Content-Type': 'image/svg+xml'});
    return response.end(
      '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="15" fill="pink"/></svg>'
    );
  }
  const token = url.searchParams.get('token');
  const locale = request.headers['accept-language'];
  const tokenLocale = /-(en|fa)(?:-|$)/.exec(token)?.[1];
  const categoryCollection = url.pathname === '/store/api/catalog/product-categories';
  const productCollection = url.pathname === '/store/api/catalog/products' && !token;
  const accept =
    categoryCollection || productCollection ? 'application/vnd.api+json' : 'application/ld+json';
  if (
    request.headers.origin !== 'https://florist.example.test' ||
    (locale !== 'en' && locale !== 'fa') ||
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
  if (url.pathname === '/store/api/content/multimedia/61') {
    return jsonLd({
      id: 61,
      url: '/fixture-photo.svg',
      mimeType: 'image/svg+xml',
      alt: {en: 'Garden roses cover', fa: 'تصویر رزهای باغ'}
    });
  }
  if (url.pathname === '/store/api/content/blog-posts') {
    const slug = url.searchParams.get('slug');
    if (slug === 'unavailable' || journalMode === 'unavailable') {
      response.writeHead(503);
      return response.end();
    }
    if (!slug && journalMode === 'empty') return jsonLd({member: []});
    const posts = [post, englishOnlyPost].map(article => ({
      ...article,
      blogPostCategory: {id: 5, label: locale === 'fa' ? 'باغبانی' : 'Gardening'}
    }));
    if (slug)
      return jsonLd({member: [...posts, draft].filter(article => article.slug[locale] === slug)});
    if (url.searchParams.get('page') === '2') return jsonLd({'hydra:member': posts});
    return jsonLd({member: [draft], view: {next: '?page=2'}});
  }
  if (url.pathname === '/store' + price['@id']) return jsonLd(price);
  if (categoryCollection) {
    if (url.searchParams.get('include') !== 'multimedia') {
      response.writeHead(400);
      return response.end();
    }
    const secondPage = url.searchParams.get('page[page]') === '2';
    const document = secondPage
      ? {
          data: categories.slice(2),
          included: [
            {
              type: 'Multimedia',
              id: '/api/content/multimedia/62',
              attributes: {id: 62, url: 'storage/category-photo.svg', mimeType: 'image/svg+xml'}
            }
          ]
        }
      : {data: categories.slice(0, 2), links: {next: '?include=multimedia&page%5Bpage%5D=2'}};
    response.writeHead(200, {'Content-Type': accept});
    return response.end(JSON.stringify(document));
  }
  if (url.pathname !== '/store/api/catalog/products') {
    response.writeHead(404);
    return response.end();
  }

  const richProduct = {
    ...product,
    description: richDescription,
    token: 'RICH',
    multimedia: [{url: '/fixture-photo.svg'}],
    latestProductPrice: price['@id']
  };
  const soldOut = {
    token: 'SOLD-OUT',
    name: {en: 'Pastel lilies', fa: 'سوسن‌های روشن'},
    inStock: false,
    latestProductPrice: {amount: 59, currency: 'USD'}
  };
  if (!token) {
    const category = url.searchParams.get('categoryId');
    const query = url.searchParams.get('search')?.toLowerCase();
    const stock = url.searchParams.get('inStock') === '1';
    const largeCatalog = Array.from({length: 765}, (_, i) => ({
      ...richProduct,
      name: {en: 'Garden rose ' + (i + 1), fa: 'رز باغی ' + (i + 1)},
      token: 'GARDEN-' + (i + 1)
    }));
    const byCategory = {42: [richProduct], 45: largeCatalog};
    const member = category ? (byCategory[category] ?? []) : [richProduct, soldOut];
    const matches = member.filter(
      item =>
        (!stock || item.inStock) &&
        (!query ||
          [item.token, ...Object.values(item.name)].some(value =>
            value.toLowerCase().includes(query)
          ))
    );
    if (url.searchParams.get('sort[createdAt]') === 'desc') matches.reverse();
    const page = Number(url.searchParams.get('page[page]'));
    const size = Number(url.searchParams.get('page[itemsPerPage]'));
    if (!page || size !== 12 || url.searchParams.get('include') !== 'latestProductPrice,multimedia')
      return response.writeHead(400).end();
    const included = [];
    const data = matches
      .slice((page - 1) * size, page * size)
      .map(({latestProductPrice, multimedia, ...attributes}, index) => {
        const currentPrice = typeof latestProductPrice === 'string' ? price : latestProductPrice;
        const priceReference = {type: 'ProductPrice', id: String(index)};
        const images = (multimedia ?? []).map((image, i) => {
          const reference = {type: 'Multimedia', id: index + '-' + i};
          included.push({...reference, attributes: image});
          return reference;
        });
        included.push({...priceReference, attributes: currentPrice});
        return {
          attributes,
          relationships: {latestProductPrice: {data: priceReference}, multimedia: {data: images}}
        };
      });
    response.writeHead(200, {'Content-Type': accept});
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
            token,
            latestProductPrice: unpriced ? null : price['@id']
          }
        ]
      : [];
  return jsonLd({member});
}).listen(Number(process.argv[2]), '127.0.0.1');
