import 'server-only';
import {cache} from 'react';
import {loadStoreConfiguration} from '../server/configuration/store-configuration';
import type {StorefrontLocaleSettings} from '../../storefront/store/locale-settings.js';

export const loadLocaleSettings = cache(
  async (tenant: string): Promise<StorefrontLocaleSettings> => {
    const {localization} = await loadStoreConfiguration(tenant);
    if (localization.kind !== 'ready') throw new Error('Invalid storefront locale configuration');
    return {
      languages: localization.value.enabledLocales,
      defaultLanguage: localization.value.defaultLocale
    };
  }
);
