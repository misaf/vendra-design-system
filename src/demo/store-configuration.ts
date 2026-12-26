import type {
  StoreConfigurationProvider,
  StorefrontProfile
} from '../storefront/store/configuration-contract.ts';
import {tenantLocalization} from '../storefront/store/configuration-validation.ts';

export function createDemoStoreConfigurationProvider({
  store,
  profile,
  localization,
  locales
}: {
  store: string;
  profile: StorefrontProfile;
  localization: unknown;
  locales?: string;
}): StoreConfigurationProvider {
  return {
    read(requestedStore) {
      if (requestedStore !== store)
        return {profile: {kind: 'unauthorized'}, localization: {kind: 'unauthorized'}};
      return {
        profile: {kind: 'ready', value: {...profile, name: {...profile.name}}},
        localization: tenantLocalization(locales, store, localization)
      };
    }
  };
}
