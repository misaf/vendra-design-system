import type {HomeProvider, HomeModel} from '../storefront/catalog/home/home-contract.ts';

export function createDemoHomeProvider(model: HomeModel): HomeProvider {
  return {
    async read() {
      return model;
    }
  };
}
