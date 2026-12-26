import 'server-only';
import {cache} from 'react';
import {connection} from 'next/server';
import {VF_STORE} from '../../../storefront/store/store-config.js';
import {createDemoStoreConfigurationProvider} from '../../../demo/store-configuration';
import {createLaravelStoreConfigurationProvider} from './laravel-provider';
import {deploymentMode} from './deployment-mode';

export const loadDeploymentMode = cache(async () => {
  const exported = process.env.NEXT_PUBLIC_VF_NEXT_EXPORT === 'true';
  if (!exported) await connection();
  return deploymentMode({
    exported,
    mode: process.env.VF_STOREFRONT_MODE,
    apiBase: process.env.VF_API_BASE,
    legacyApiBase: VF_STORE.apiBase,
    origin: process.env.VF_ORIGIN,
    liveHint: Boolean(process.env.VF_STOREFRONT_PROFILE || process.env.VF_BFF_SECRET)
  });
});

export const loadStoreConfiguration = cache(async (tenant: string) => {
  const mode = await loadDeploymentMode();
  const localization = {languages: VF_STORE.languages, defaultLanguage: VF_STORE.defaultLanguage};
  const provider =
    mode.kind === 'laravel'
      ? createLaravelStoreConfigurationProvider({
          store: VF_STORE.tenant,
          profile: process.env.VF_STOREFRONT_PROFILE,
          locales: process.env.VF_TENANT_LOCALE_SETTINGS,
          legacyLocales: localization
        })
      : createDemoStoreConfigurationProvider({
          store: VF_STORE.tenant,
          localization,
          locales:
            process.env.NEXT_PUBLIC_VF_NEXT_EXPORT === 'true'
              ? undefined
              : process.env.VF_TENANT_LOCALE_SETTINGS,
          profile: {
            name: VF_STORE.brand,
            locality: '',
            country: '',
            mobilePhone: VF_STORE.phone,
            officePhone: '',
            email: VF_STORE.email,
            hoursOpen: VF_STORE.hours.week[0]?.opens ?? '',
            hoursClose: VF_STORE.hours.week[0]?.closes ?? '',
            mapQuery: '',
            whatsappPhone: VF_STORE.whatsapp?.split('/').at(-1) ?? '',
            telegramUsername: '',
            instagramUsername: VF_STORE.instagram?.label ?? ''
          }
        });
  return provider.read(tenant);
});
