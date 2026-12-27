import 'server-only';
import type {ComponentType} from 'react';
import {loadLocaleSettings} from '../../platform/locale/server-settings';
import {requireLocale} from '../../platform/locale/route-locale';
import {storefrontApiBase} from '../../platform/server/catalog-mode';
import {CatalogNotice} from '../../storefront/catalog/CatalogNotice.jsx';
import {liveCatalogCopy} from '../../storefront/catalog/live-copy.js';
import {unsupportedPublicContent} from '../../storefront/content/content-composition.ts';
import type {StorefrontPreviewProps} from '../../storefront/session/page-context';
import {VF_STORE} from '../../storefront/store/store-config.js';
import {renderDemoScreen, renderLiveScreen} from './route-page';

/** A published content route may be enabled only by a supported authoritative read. */
export function contentPage<Segments extends object = Record<never, never>>(
  path: string | ((params: Segments) => string),
  Screen: ComponentType<StorefrontPreviewProps>
) {
  return async function Page({params}: {params: Promise<{locale: string} & Segments>}) {
    const values = await params;
    const settings = await loadLocaleSettings(VF_STORE.tenant);
    const lang = requireLocale(values.locale, settings);
    const segment = typeof path === 'string' ? path : path(values);
    if (!(await storefrontApiBase()))
      return renderDemoScreen(lang, segment, <Screen />, false, settings);
    const result = unsupportedPublicContent();
    const reason = result.kind === 'unsupported' ? 'featureUnavailable' : 'error';
    return renderLiveScreen(
      lang,
      segment,
      <CatalogNotice reason={reason} />,
      settings,
      liveCatalogCopy(lang, settings)[reason]
    );
  };
}
