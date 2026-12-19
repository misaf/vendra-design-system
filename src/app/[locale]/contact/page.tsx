import {renderDemoScreen, renderLiveScreen} from '../../_routing/route-page';
import {loadLocaleSettings} from '../../../platform/locale/server-settings';
import {requireLocale} from '../../../platform/locale/route-locale';
import {storefrontApiBase} from '../../../platform/server/catalog-mode';
import {VF_STORE} from '../../../storefront/store/store-config.js';
import {vfCopy} from '../../../storefront/content/contact/copy.js';
import ContactScreen from '../../../storefront/content/contact/ContactScreen.jsx';

export default async function Page({params}: {params: Promise<{locale: string}>}) {
  const settings = await loadLocaleSettings(VF_STORE.tenant);
  const lang = requireLocale((await params).locale, settings);
  if (!(await storefrontApiBase())) {
    return renderDemoScreen(lang, 'contact', <ContactScreen />, false, settings);
  }

  const copy = vfCopy({lang, localeSettings: settings});
  return renderLiveScreen(lang, 'contact', <ContactScreen />, settings, copy.eb);
}
