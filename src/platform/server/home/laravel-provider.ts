import 'server-only';
import {
  storefrontCatalog,
  storefrontFeaturedProducts
} from '../../../storefront/catalog/laravel/storefront-catalog';
import {storefrontJournal} from '../../../storefront/content/laravel/journal';
import {
  createPublicHomeProvider,
  homeCollection
} from '../../../storefront/catalog/home/public-home-provider';
import type {StorefrontLocaleSettings} from '../../../storefront/store/locale-settings.js';
import {journalMetadata} from '../../../storefront/content/journal/journal-model.ts';

export function createLaravelHomeProvider(request: {
  apiBase: string;
  lang: string;
  settings: StorefrontLocaleSettings;
  journalEnabled: boolean;
  newsletterEnabled: boolean;
  wishlistEnabled: boolean;
}) {
  return createPublicHomeProvider({
    catalog: async () => {
      const result = await storefrontCatalog(request, {showCategory: true});
      if (result.kind !== 'found')
        return {
          categories: {kind: 'failed', reason: 'unavailable'},
          products: {kind: 'failed', reason: 'unavailable'}
        };
      return {
        categories: homeCollection(result.catalog.categories),
        products: homeCollection(result.catalog.products)
      };
    },
    featured: async () => {
      const result = await storefrontFeaturedProducts(request);
      return result.kind === 'found'
        ? homeCollection(result.products)
        : {kind: 'failed', reason: 'unavailable'};
    },
    journal: async () => {
      if (!request.journalEnabled) return {kind: 'disabled'};
      const result = await storefrontJournal(request, 3);
      if (result.kind !== 'found') return {kind: 'failed', reason: 'unavailable'};
      return homeCollection(
        result.stories.map(story => ({
          ...story,
          meta: journalMetadata(story, request.lang, request.settings)
        }))
      );
    },
    newsletter: request.newsletterEnabled,
    saved: request.wishlistEnabled
  });
}
