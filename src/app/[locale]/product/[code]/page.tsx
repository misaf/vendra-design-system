import {notFound} from 'next/navigation';
import {renderDemoScreen} from '@storefront/src/app/_routing/route-page';
import {liveCatalogBase} from '@storefront/src/app/_live-catalog/catalog-mode';
import {liveProductPage} from '@storefront/src/storefront/catalog/LiveCatalogPage';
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
  const apiBase = await liveCatalogBase();
  if (apiBase) {
    const screen = await liveProductPage(apiBase, lang, segment, settings);
    return screen ?? notFound();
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
