import 'server-only';
import type {StorefrontLocaleSettings} from '../../storefront/store/locale-settings.js';
import {loadLocaleSettings} from '../../platform/locale/server-settings';
import {VF_STORE} from '../../storefront/store/store-config.js';
import {notFound} from 'next/navigation';
import type {ComponentType, ReactNode} from 'react';
import {StorefrontScreen} from '../_document/StorefrontScreen';
import {routeHead} from './route-head.mjs';
import {requireLocale} from '@storefront/src/platform/locale/route-locale';
import {profileName} from '../../storefront/store/profile-presentation.ts';
import {loadStoreConfiguration} from '../../platform/server/configuration/store-configuration';
import {publicProfile} from '../../storefront/store/configuration-validation';
import {
  liveJournalEnabled,
  liveOrderingEnabled,
  storefrontApiBase
} from '../../platform/server/catalog-mode';
import {browserCustomerSession} from '../../platform/server/browser-customer-session';
import {LiveOrdering} from '../../storefront/checkout/order-checkout/LiveOrdering';
import {orderingCopy} from '../../storefront/checkout/order-checkout/live-copy';
import {CatalogNotice} from '../../storefront/catalog/CatalogNotice.jsx';
import {liveCatalogCopy} from '../../storefront/catalog/live-copy.js';
import {VF_SEO} from '../../storefront/shell/seo.js';
import type {StorefrontPreviewProps} from '../../storefront/session/page-context';
import {readLiveCatalogQuery} from '../../storefront/shell/routing.js';
import {storefrontCatalog} from '../../storefront/catalog/laravel/storefront-catalog';
import {storefrontJournal, type JournalStory} from '../../storefront/content/laravel/journal';

// Route files select their page component. Next.js serializes only that route's component
// reference, with the persistent storefront session supplied by the shared layout.
export function storefrontPage<Segments extends object = Record<never, never>>(
  path: string | ((params: Segments) => string),
  Screen: ComponentType<
    StorefrontPreviewProps & {catalog?: Catalog; journalStories?: JournalStory[]}
  >,
  {fallback = false, catalog = false} = {}
) {
  return async function Page({
    params,
    searchParams
  }: {
    params: Promise<{locale: string} & Segments>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
  }) {
    const values = await params;
    const settings = await loadLocaleSettings(VF_STORE.tenant);
    const lang = requireLocale(values.locale, settings);
    const segment = typeof path === 'function' ? path(values) : path;
    const apiBase = await storefrontApiBase();
    if (apiBase) {
      if (fallback) notFound();
      const copy = liveCatalogCopy(lang, settings);
      if (!catalog) {
        const ordering = segment === 'bag' || segment === 'checkout';
        if (ordering && liveOrderingEnabled() && browserCustomerSession()) {
          return renderLiveScreen(
            lang,
            segment,
            <LiveOrdering view={segment} />,
            settings,
            orderingCopy(lang)[segment]
          );
        }
        const reason = ordering ? 'restricted' : 'featureUnavailable';
        return renderLiveScreen(
          lang,
          segment,
          <CatalogNotice reason={reason} />,
          settings,
          copy[reason]
        );
      }
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(await searchParams)) {
        if (typeof value === 'string') query.set(key, value);
      }
      const view = segment.split('/')[0] || 'home';
      const request = {apiBase, lang, settings};
      const [result, journal] = await Promise.all([
        storefrontCatalog(request, {
          slug: 'category' in values ? decodeCatalogSegment(String(values.category)) : undefined,
          ...readLiveCatalogQuery(view, query),
          showCategory: view === 'home' || view === 'shop' || view === 'search'
        }),
        view === 'home' && liveJournalEnabled() ? storefrontJournal(request, 3) : undefined
      ]);
      if (result.kind === 'missing') notFound();
      if (result.kind === 'unavailable')
        return renderLiveScreen(lang, segment, <CatalogNotice />, settings, copy.error);
      const title =
        result.catalog.categories.find(category => category.active)?.label ?? copy.catalog;
      return renderLiveScreen(
        lang,
        segment,
        <Screen
          catalog={result.catalog}
          journalStories={journal?.kind === 'found' ? journal.stories : undefined}
        />,
        settings,
        title
      );
    }
    return renderDemoScreen(lang, segment, <Screen />, fallback, settings);
  };
}

// App Router can retain percent escapes in dynamic parameters, particularly on direct
// requests for non-ASCII slugs. Query Laravel with the catalog's actual identifier.
export function decodeCatalogSegment(segment: string) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

type Catalog = Extract<Awaited<ReturnType<typeof storefrontCatalog>>, {kind: 'found'}>['catalog'];

export async function renderLiveScreen(
  lang: string,
  segment: string,
  screen: ReactNode,
  settings: StorefrontLocaleSettings,
  title: string
) {
  const configuration = await loadStoreConfiguration(VF_STORE.tenant);
  const profile = publicProfile(configuration.profile);
  const brand = profileName(profile, lang, settings);
  return (
    <StorefrontScreen
      initialTags={VF_SEO.headTags({
        title: brand ? title + ' · ' + brand : title,
        noindex: true
      })}
      address={[lang, segment].filter(Boolean).join('/') + '/'}
      view={segment.split('/')[0] || 'home'}
      fallbackLang={null}
    >
      {screen}
    </StorefrontScreen>
  );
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
