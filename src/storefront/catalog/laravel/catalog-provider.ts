import 'server-only';
import type {CatalogModel, CatalogProvider} from '../catalog-contract.ts';
import {publicCatalogModel} from '../public-catalog.ts';
import {storefrontCatalog} from './storefront-catalog';
import {liveCatalogCopy} from '../live-copy.js';
import {VF_STORE} from '../../store/store-config.js';

export function createLaravelCatalogProvider(
  request: Parameters<typeof storefrontCatalog>[0],
  saved: boolean
): CatalogProvider<Promise<CatalogModel>> {
  return {
    async read(query) {
      const result = await storefrontCatalog(request, {
        slug: query.category,
        page: query.page,
        stock: query.view === 'shop' && query.stock,
        sort: query.sort,
        min: query.view === 'shop' ? query.min : undefined,
        max: query.view === 'shop' ? query.max : undefined,
        search: query.view === 'search' ? query.search : undefined,
        showCategory: true
      });
      return publicCatalogModel(
        query,
        result.kind === 'found' ? result.catalog : null,
        {
          size: VF_STORE.shopPageSize,
          all: liveCatalogCopy(request.lang, request.settings).all,
          heading: liveCatalogCopy(request.lang, request.settings).catalog,
          saved
        },
        result.kind === 'missing'
      );
    }
  };
}
