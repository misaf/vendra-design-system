import {notFound} from 'next/navigation';
import {
  decodeCatalogSegment,
  renderDemoScreen,
  renderLiveScreen
} from '@storefront/src/app/_routing/route-page';
import {storefrontApiBase} from '@storefront/src/platform/server/catalog-mode';
import {storefrontProduct} from '@storefront/src/storefront/catalog/laravel/storefront-catalog';
import {CatalogNotice} from '@storefront/src/storefront/catalog/CatalogNotice.jsx';
import {liveCatalogCopy} from '@storefront/src/storefront/catalog/live-copy.js';
import {loadLocaleSettings} from '@storefront/src/platform/locale/server-settings';
import {VF_STORE} from '@storefront/src/storefront/store/store-config.js';
import {requireLocale} from '@storefront/src/platform/locale/route-locale';
import ProductScreen from '../../../../storefront/catalog/product/ProductScreen.jsx';
import {demoProductCodes, readDemoProduct} from '@storefront/src/demo/catalog.mjs';

export function generateStaticParams() {
  return demoProductCodes().map(code => ({code}));
}

export default async function Page({params}: {params: Promise<{locale: string; code: string}>}) {
  const {locale, code} = await params;
  const settings = await loadLocaleSettings(VF_STORE.tenant);
  const lang = requireLocale(locale, settings);
  const segment = encodeURIComponent(code);
  const apiBase = await storefrontApiBase();
  if (apiBase) {
    const result = await storefrontProduct({apiBase, lang, settings}, decodeCatalogSegment(code));
    if (result.kind === 'missing') notFound();
    if (result.kind === 'unavailable')
      return renderLiveScreen(
        lang,
        'product/' + segment,
        <CatalogNotice />,
        settings,
        liveCatalogCopy(lang, settings).error
      );
    return renderLiveScreen(
      lang,
      'product/' + segment,
      <ProductScreen product={result.product} details={result.details} liveOffer />,
      settings,
      result.details.name
    );
  }
  const fixture = readDemoProduct(code, lang, settings);
  return renderDemoScreen(
    lang,
    'product/' + segment,
    fixture && <ProductScreen {...fixture} />,
    false,
    settings
  );
}
