import 'server-only';

import {notFound} from 'next/navigation';
import {requireLocale} from '../../platform/locale/route-locale';
import {loadLocaleSettings} from '../../platform/locale/server-settings';
import {liveJournalEnabled, storefrontApiBase} from '../../platform/server/catalog-mode';
import {CatalogNotice} from '../../storefront/catalog/CatalogNotice.jsx';
import {publicJournalCopy} from '../../storefront/content/journal/copy.js';
import JournalScreen from '../../storefront/content/journal/JournalScreen.jsx';
import PostScreen from '../../storefront/content/journal/post/PostScreen.jsx';
import NotFoundScreen from '../../storefront/shell/not-found/NotFoundScreen';
import {storefrontArticle, storefrontJournal} from '../../storefront/content/laravel/journal';
import {VF_STORE, vfFeatures} from '../../storefront/store/store-config.js';
import {decodeCatalogSegment, renderDemoScreen, renderLiveScreen} from './route-page';

export async function journalPage({params}: {params: Promise<{locale: string; post?: string}>}) {
  const values = await params;
  const settings = await loadLocaleSettings(VF_STORE.tenant);
  const lang = requireLocale(values.locale, settings);
  const slug = values.post === undefined ? undefined : decodeCatalogSegment(values.post);
  const segment = slug === undefined ? 'journal' : 'journal/' + encodeURIComponent(slug);
  const apiBase = await storefrontApiBase();
  if (!apiBase) {
    const screen = !vfFeatures().journal ? (
      <NotFoundScreen />
    ) : slug === undefined ? (
      <JournalScreen />
    ) : (
      <PostScreen />
    );
    return renderDemoScreen(lang, segment, screen, false, settings);
  }

  if (!liveJournalEnabled()) notFound();
  const request = {apiBase, lang, settings};
  const copy = publicJournalCopy({lang, localeSettings: settings});
  if (slug === undefined) {
    const result = await storefrontJournal(request);
    if (result.kind === 'found') {
      return renderLiveScreen(
        lang,
        segment,
        <JournalScreen stories={result.stories} />,
        settings,
        copy.hA + ' ' + copy.hB
      );
    }
    const title = copy.migration.unavailable;
    return renderLiveScreen(lang, segment, <CatalogNotice title={title} />, settings, title);
  }

  const result = await storefrontArticle(request, slug);
  if (result.kind === 'missing') notFound();
  if (result.kind === 'unavailable') {
    const title = copy.migration.articleUnavailable;
    return renderLiveScreen(lang, segment, <CatalogNotice title={title} />, settings, title);
  }
  return renderLiveScreen(
    lang,
    segment,
    <PostScreen article={result.article} />,
    settings,
    result.article.title
  );
}
