import type {HomeModel, HomeProduct} from './home-contract.ts';
import {defaultHomeSections} from './home-settings.ts';
import {homeCollection} from './public-home-provider.ts';
import type {StorefrontLocaleSettings} from '../../store/locale-settings.js';
import {
  VF_STORE,
  vfFeatures,
  vfCopyLanguage,
  vfLocale,
  vfLocalize
} from '../../store/store-config.js';
import {VF_PRODUCTS, vfProductBadge, vfProductImage, vfProductSub} from '../catalog.js';
import {VF_CATEGORY_COPY, VF_SHOP_OCCASIONS, VF_SHOP_OCCASION_COPY} from '../categories.js';
import {VF_CATEGORY_SLUGS} from '../product-categories.js';
import {vfCategoryImage} from '../category-images.js';
import {VF_JCATS, VF_POSTS} from '../../content/journal-content.js';
import {vfJournalImage} from '../../content/journal-images.js';
import {vfSeparator, vfMoney} from '../../pricing/formatting.js';
import {vfFloristData} from '../../shell/structured-data.js';

export function sampleHomeModel(lang: string, settings: StorefrontLocaleSettings): HomeModel {
  const language = vfCopyLanguage(lang, settings);
  const locale = vfLocale(lang, settings);
  const features = vfFeatures();
  const available = VF_PRODUCTS.filter(product => product.inStock !== false);
  const featured = VF_STORE.featuredProducts.flatMap(id => {
    const product = available.find(item => item.id === id);
    return product ? [product] : [];
  });
  const others = available.filter(product => !featured.includes(product));
  const studio = others.length >= 4 ? others : available;
  const card = (product: (typeof VF_PRODUCTS)[number]): HomeProduct => ({
    id: product.id,
    name: product.id,
    images: [vfProductImage(product, language)],
    sub: vfProductSub(product, lang),
    badge: vfProductBadge(product, language),
    price: vfMoney(product.price, locale.code.split('-')[0], locale),
    stock: product.stock,
    tracking: {id: product.id, cat: product.cat, price: product.price}
  });
  return {
    sections: defaultHomeSections(),
    categories: homeCollection(
      VF_CATEGORY_SLUGS.map(slug => ({
        slug,
        label:
          (vfLocalize(VF_CATEGORY_COPY, lang, settings) as Record<string, string>)[slug] || slug,
        image: vfCategoryImage(slug)
      }))
    ),
    featured: homeCollection(featured.map(card)),
    studio: homeCollection(studio.map(card)),
    occasions: homeCollection(
      VF_SHOP_OCCASIONS.map(id => {
        const designs = VF_PRODUCTS.filter(product => product.occasions.includes(id));
        return {
          id,
          label:
            (vfLocalize(VF_SHOP_OCCASION_COPY, lang, settings) as Record<string, string>)[id] || id,
          count: designs.length,
          image: designs.length ? vfProductImage(designs[0], language) : undefined
        };
      })
    ),
    weddings: features.weddings
      ? {kind: 'ready', value: {destination: 'weddings'}}
      : {kind: 'disabled'},
    journal: features.journal
      ? homeCollection(
          VF_POSTS.slice(0, VF_STORE.homePosts).map(post => {
            const category = VF_JCATS.find(item => item[0] === post.cat);
            return {
              slug: post.id,
              title: post[language][0],
              image: vfJournalImage(post.image),
              excerpt: post[language][1],
              meta:
                (category
                  ? (language === 'fa' ? category[2] : category[1]) + vfSeparator(language)
                  : '') + post[language][3]
            };
          })
        )
      : {kind: 'disabled'},
    newsletter: features.newsletter
      ? {kind: 'ready', value: {confirmation: 'preview'}}
      : {kind: 'disabled'},
    featuredKind: 'ready-to-send',
    studioKind: 'studio',
    journalKind: 'studio',
    saved: 'local',
    structuredData: [vfFloristData(lang, undefined, settings)]
  };
}
