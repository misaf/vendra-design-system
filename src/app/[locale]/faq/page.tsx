import {loadLocaleSettings} from '../../../platform/locale/server-settings';
import {requireLocale} from '../../../platform/locale/route-locale';
import {storefrontApiBase} from '../../../platform/server/catalog-mode';
import {faqPageCopy} from '../../../storefront/content/faq/copy.js';
import FaqScreen from '../../../storefront/content/faq/FaqScreen';
import {storefrontFaq} from '../../../storefront/content/laravel/faq';
import {VF_STORE} from '../../../storefront/store/store-config.js';
import {renderDemoScreen, renderLiveScreen} from '../../_routing/route-page';

export default async function FaqPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const settings = await loadLocaleSettings(VF_STORE.tenant);
  const lang = requireLocale(locale, settings);
  const apiBase = await storefrontApiBase();
  if (!apiBase) return renderDemoScreen(lang, 'faq', <FaqScreen />, false, settings);

  const faq = await storefrontFaq({apiBase, lang, settings});
  const copy = faqPageCopy(lang, settings);
  return renderLiveScreen(
    lang,
    'faq',
    <FaqScreen faq={faq} />,
    settings,
    copy.titleA + ' ' + copy.titleB
  );
}
