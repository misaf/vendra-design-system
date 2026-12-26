import type {CatalogModel, CatalogProvider} from './catalog-contract.ts';
import type {StorefrontLocaleSettings} from '../store/locale-settings.js';
import {createSampleCatalogProvider} from './sample-catalog-provider.ts';
import {publicCatalogModel} from './public-catalog.ts';
import {VF_STORE} from '../store/store-config.js';
import {liveCatalogCopy} from './live-copy.js';

/** Route composition supplies the server result. Standalone previews use the sample reader. */
export function catalogReader(
  model: CatalogModel | undefined,
  live: boolean | undefined,
  lang: string,
  settings: StorefrontLocaleSettings
): CatalogProvider {
  if (model) return {read: () => model};
  if (live)
    return {
      read: query =>
        publicCatalogModel(query, null, {
          all: liveCatalogCopy(lang, settings).all,
          heading: liveCatalogCopy(lang, settings).catalog,
          size: VF_STORE.shopPageSize,
          saved: false
        })
    };
  return createSampleCatalogProvider(lang, settings);
}
