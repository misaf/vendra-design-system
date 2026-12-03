import 'server-only';
import type {StorefrontLocaleSettings} from '../../storefront/store/locale-settings.js';
import {loadLocaleSettings} from '../../platform/locale/server-settings';
import {VF_STORE} from '../../storefront/store/store-config.js';
import {notFound} from 'next/navigation';
import type {ComponentType, ReactNode} from 'react';
import {StorefrontScreen} from '../_document/StorefrontScreen';
import {routeHead} from './route-head.mjs';
import {requireLocale} from '@storefront/src/platform/locale/route-locale';
import {liveCatalogBase} from '../_live-catalog/catalog-mode';
import {liveCatalogPage} from '../../storefront/catalog/LiveCatalogPage';

// Route files select their page component. Next.js serializes only that route's component
// reference, with the persistent storefront session supplied by the shared layout.
export function storefrontPage<Segments extends object = Record<never, never>>(
  path: string | ((params: Segments) => string),
  Screen: ComponentType,
  {fallback = false} = {}
) {
  return async function Page({params}: {params: Promise<{locale: string} & Segments>}) {
    const values = await params;
    const settings = await loadLocaleSettings(VF_STORE.tenant);
    const lang = requireLocale(values.locale, settings);
    const segment = typeof path === 'function' ? path(values) : path;
    const apiBase = await liveCatalogBase();
    if (apiBase) {
      if (fallback) notFound();
      const screen = await liveCatalogPage(apiBase, lang, segment, settings);
      return screen ?? notFound();
    }
    return renderDemoScreen(lang, segment, <Screen />, fallback, settings);
  };
}

export function renderDemoScreen(
  lang: ReturnType<typeof requireLocale>,
  segment: string,
  screen: ReactNode,
  fallback = false,
  localeSettings?: StorefrontLocaleSettings
) {
  const address = [lang, segment].filter(Boolean).join('/') + '/';
  const {tags, route} = routeHead(address, {
    lang,
    localeSettings,
    base: process.env.NEXT_PUBLIC_VF_BASE_PATH + '/',
    origin: process.env.VF_ORIGIN || ''
  });
  // The export host serves its own 404 document, which also restores runtime tracking URLs.
  if (route.view === 'notfound' && process.env.NEXT_PUBLIC_VF_NEXT_EXPORT !== 'true') notFound();
  return (
    <StorefrontScreen
      initialTags={tags}
      address={address}
      view={fallback ? 'notfound' : route.view}
      fallbackLang={fallback ? lang : null}
    >
      {route.view === 'notfound' && !fallback ? null : screen}
    </StorefrontScreen>
  );
}
