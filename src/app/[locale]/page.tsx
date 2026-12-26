import {renderDemoScreen, renderLiveScreen} from '../_routing/route-page';
import {requireLocale} from '../../platform/locale/route-locale';
import {loadLocaleSettings} from '../../platform/locale/server-settings';
import {
  storefrontApiBase,
  liveJournalEnabled,
  liveNewsletterHttp,
  liveWishlistEnabled
} from '../../platform/server/catalog-mode';
import {createLaravelHomeProvider} from '../../platform/server/home/laravel-provider';
import {createDemoHomeProvider} from '../../demo/home-provider';
import {sampleHomeModel} from '../../storefront/catalog/home/sample-home-model';
import {VF_STORE} from '../../storefront/store/store-config.js';
import {liveCatalogCopy} from '../../storefront/catalog/live-copy.js';
import HomeScreen from '../../storefront/catalog/home/HomeScreen.jsx';

export default async function Page({params}: {params: Promise<{locale: string}>}) {
  const settings = await loadLocaleSettings(VF_STORE.tenant);
  const lang = requireLocale((await params).locale, settings);
  const apiBase = await storefrontApiBase();
  const provider = apiBase
    ? createLaravelHomeProvider({
        apiBase,
        lang,
        settings,
        journalEnabled: liveJournalEnabled(),
        newsletterEnabled: Boolean(liveNewsletterHttp(apiBase, lang)),
        wishlistEnabled: liveWishlistEnabled()
      })
    : createDemoHomeProvider(sampleHomeModel(lang, settings));
  const home = await provider.read();
  return apiBase
    ? renderLiveScreen(
        lang,
        '',
        <HomeScreen home={home} />,
        settings,
        liveCatalogCopy(lang, settings).catalog
      )
    : renderDemoScreen(lang, '', <HomeScreen home={home} />, false, settings);
}
