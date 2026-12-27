import {VF_JCATS, VF_POSTS} from '../journal-content.js';
import {vfJournalImage} from '../journal-images.js';
import {vfSeparator} from '../../pricing/formatting.js';
import {vfRouteUrl} from '../../shell/routing.js';
import {vfCopyLanguage, vfLocalize} from '../../store/store-config.js';
import {vfPostHead} from './post/copy.js';
import {vfProduct, vfProductImage} from '../../catalog/catalog.js';

function sampleCard(post, lang, settings, related = false) {
  const text = post[vfCopyLanguage(lang, settings)];
  const category = VF_JCATS.find(x => x[0] === post.cat);
  const label = vfCopyLanguage(lang, settings) === 'fa' ? category[2] : category[1];
  return {
    slug: post.id,
    title: text[0],
    excerpt: text[1],
    image: vfJournalImage(post.image),
    category: {id: post.cat, label},
    href: vfRouteUrl({view: 'post', post: post.id, lang}),
    searchText: text.join(' '),
    meta: (related ? [label, text[2]] : [label, text[3], text[2]]).join(vfSeparator(lang))
  };
}

/** @returns {import('../content-contract.ts').ContentResult<import('../content-contract.ts').JournalListing>} */
export function sampleJournal(lang, settings) {
  const fa = vfCopyLanguage(lang, settings) === 'fa';
  return {
    kind: 'found',
    value: {
      categories: [...VF_JCATS, ['updates', 'Updates', 'خبرها']].map(([id, en, faLabel]) => ({
        id,
        label: fa ? faLabel : en
      })),
      stories: VF_POSTS.map(post => sampleCard(post, lang, settings))
    }
  };
}

/** @returns {import('../content-contract.ts').ContentResult<import('../content-contract.ts').ArticleContent>} */
export function sampleArticle(id, lang, settings, productCard = undefined) {
  const post = VF_POSTS.find(p => p.id === id);
  if (!post) return {kind: 'missing'};
  const story = sampleCard(post, lang, settings);
  const text = post[vfCopyLanguage(lang, settings)];
  story.meta = text.slice(2).join(vfSeparator(lang));
  const classic = !post.body && post.classic ? vfLocalize(post.classic, lang, settings) : undefined;
  const blocks = (vfLocalize(post.body, lang, settings) || []).flatMap(
    /** @returns {import('../content-contract.ts').JournalBlock[]} */ ([type, value, caption]) => {
      switch (type) {
        case 'p':
          return [{paragraph: true, value}];
        case 'h':
          return [{heading: true, value}];
        case 'quote':
          return [{quote: true, value}];
        case 'tips':
          return [{tips: true, value, ordered: false}];
        case 'img': {
          const photo = vfJournalImage(typeof value === 'string' ? value : value.src);
          return photo ? [{image: true, photo, caption}] : [];
        }
        default:
          return [];
      }
    }
  );
  return {
    kind: 'found',
    value: {
      story,
      intro: text[1],
      blocks,
      classic: classic ? {...classic, image: story.image} : undefined,
      shopLabel: vfLocalize(post.shop, lang, settings),
      related: VF_POSTS.filter(p => p.id !== id)
        .slice(0, 3)
        .map(p => sampleCard(p, lang, settings, true)),
      products: productCard
        ? (post.products || []).map(productId => {
            const product = vfProduct(productId);
            return {
              ...productCard.productLink(productId),
              name: product.id,
              price: productCard.m(product.price),
              stock: product.stock,
              images: [vfProductImage(product, lang)]
            };
          })
        : []
    }
  };
}

export function sampleArticleHead(id, lang, settings) {
  return (
    vfPostHead(
      VF_POSTS.find(p => p.id === id),
      lang,
      undefined,
      settings
    ) ?? undefined
  );
}
