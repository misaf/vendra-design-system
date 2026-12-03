import 'server-only';
import {cache} from 'react';
import {connection} from 'next/server';
import {VF_STORE} from '../../storefront/store/store-config.js';
import {
  defineLocaleSettings,
  type StorefrontLocaleSettings
} from '../../storefront/store/locale-settings.js';

// Read the current deployment's tenant after the static-export boundary. A future backend loader
// can return the same validated shape. The request cache keeps each tenant's settings separate.
export const loadLocaleSettings = cache(
  async (tenant: string): Promise<StorefrontLocaleSettings> => {
    const local = {languages: VF_STORE.languages, defaultLanguage: VF_STORE.defaultLanguage};
    if (process.env.NEXT_PUBLIC_VF_NEXT_EXPORT === 'true') return local;
    await connection();
    const raw = process.env.VF_TENANT_LOCALE_SETTINGS;
    if (!raw) return local;
    const tenants = JSON.parse(raw) as Record<string, StorefrontLocaleSettings>;
    return Object.hasOwn(tenants, tenant) ? defineLocaleSettings(tenants[tenant]) : local;
  }
);
