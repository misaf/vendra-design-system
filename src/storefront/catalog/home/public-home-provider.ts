import type {
  HomeCategory,
  HomeModel,
  HomeProduct,
  HomeProvider,
  HomeStory
} from './home-contract.ts';
import {defaultHomeSections, homeSectionSettings} from './home-settings.ts';
import type {ConfigurationResult} from '../../store/configuration-contract.ts';

export function homeCollection<T>(records: T[]): ConfigurationResult<T[]> {
  return records.length ? {kind: 'ready', value: records} : {kind: 'empty'};
}

export function createPublicHomeProvider({
  catalog,
  featured,
  journal,
  newsletter,
  saved,
  sections
}: {
  catalog: () => Promise<{
    categories: ConfigurationResult<HomeCategory[]>;
    products: ConfigurationResult<HomeProduct[]>;
  }>;
  featured: () => Promise<ConfigurationResult<HomeProduct[]>>;
  journal: () => Promise<ConfigurationResult<HomeStory[]>>;
  newsletter: boolean;
  saved: boolean;
  sections?: unknown;
}): HomeProvider {
  return {
    async read() {
      const [catalogResult, featuredResult, journalResult] = await Promise.all([
        catalog().catch(() => ({
          categories: {kind: 'failed', reason: 'unavailable'} as const,
          products: {kind: 'failed', reason: 'unavailable'} as const
        })),
        featured().catch(() => ({kind: 'failed', reason: 'unavailable'}) as const),
        journal().catch(() => ({kind: 'failed', reason: 'unavailable'}) as const)
      ]);
      const model: HomeModel = {
        sections: sections === undefined ? defaultHomeSections() : homeSectionSettings(sections),
        categories: catalogResult.categories,
        featured: featuredResult,
        studio: catalogResult.products,
        occasions: {kind: 'unsupported'},
        weddings: {kind: 'unsupported'},
        journal: journalResult,
        newsletter: newsletter
          ? {kind: 'ready', value: {confirmation: 'subscription'}}
          : {kind: 'disabled'},
        featuredKind: 'featured',
        studioKind: 'catalog',
        journalKind: 'journal',
        saved: saved ? 'customer' : 'unsupported'
      };
      return model;
    }
  };
}
