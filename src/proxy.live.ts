import {NextResponse, type NextRequest} from 'next/server';
import {VF_STORE} from './storefront/store/store-config.js';
import {tenantLocalization} from './storefront/store/configuration-validation.ts';
import {disabledLocalePath} from './platform/locale/disabled-locale';
import {deploymentMode} from './platform/server/configuration/deployment-mode';
import {createStorefrontLaravelHttp} from './platform/server/laravel-http';
import {loadLiveCategories} from './storefront/catalog/laravel/catalog.mjs';
import {storefrontArticle} from './storefront/content/laravel/journal';
import {localizedNavigationText} from './storefront/shell/navigation-settings';
import {navigationCategories} from './storefront/shell/shell-validation';
import {vfLiveRouteSegment} from './storefront/shell/routing.js';

export async function proxy(request: NextRequest) {
  if (!['GET', 'HEAD'].includes(request.method)) return NextResponse.next();
  const localization = tenantLocalization(process.env.VF_TENANT_LOCALE_SETTINGS, VF_STORE.tenant, {
    languages: VF_STORE.languages,
    defaultLanguage: VF_STORE.defaultLanguage
  });
  if (localization.kind !== 'ready') return NextResponse.next();
  const settings = {
    languages: localization.value.enabledLocales,
    defaultLanguage: localization.value.defaultLocale
  };
  const disabled = disabledLocalePath(request.nextUrl.pathname, settings);
  if (!disabled) return NextResponse.next();

  const target = request.nextUrl.clone();
  target.pathname = disabled.pathname;
  const resource = /^\/[^/]+\/(shop|journal)\/([^/]+)\/?$/.exec(request.nextUrl.pathname);
  if (resource) {
    const mode = deploymentMode({
      exported: false,
      mode: process.env.VF_STOREFRONT_MODE,
      apiBase: process.env.VF_API_BASE,
      legacyApiBase: VF_STORE.apiBase,
      origin: process.env.VF_ORIGIN,
      liveHint: Boolean(process.env.VF_STOREFRONT_PROFILE || process.env.VF_BFF_SECRET)
    });
    if (mode.kind === 'laravel') {
      // Only public catalog/content is consulted, and only for an obsolete locale URL.
      const [, view, encoded] = resource;
      try {
        const slug = decodeURIComponent(encoded);
        if (!vfLiveRouteSegment(slug)) return NextResponse.next();
        let translated: unknown;
        if (view === 'shop') {
          const http = createStorefrontLaravelHttp({apiBase: mode.apiBase, lang: disabled.locale});
          const categories = await loadLiveCategories(http, false);
          const category = navigationCategories(categories).find(item =>
            Object.values(item.slug).includes(slug)
          );
          translated =
            category &&
            localizedNavigationText(
              category.slug,
              settings.defaultLanguage,
              settings.defaultLanguage
            );
        } else if (process.env.VF_JOURNAL_ENABLED === '1') {
          const article = await storefrontArticle(
            {
              apiBase: mode.apiBase,
              lang: disabled.locale,
              settings: {
                ...settings,
                languages: [...new Set([...settings.languages, disabled.locale])]
              }
            },
            slug
          );
          if (article.kind === 'found')
            translated = article.article.slugs[settings.defaultLanguage];
        }
        // Keep the existing missing-resource behavior if its target translation is unavailable.
        if (typeof translated !== 'string' || !vfLiveRouteSegment(translated))
          return NextResponse.next();
        target.pathname =
          '/' + settings.defaultLanguage + '/' + view + '/' + encodeURIComponent(translated) + '/';
      } catch {
        return NextResponse.next();
      }
    }
  }
  return NextResponse.redirect(target);
}

export const config = {
  matcher: ['/((?!api|_next|assets|favicon.ico|robots.txt|sitemap.xml).*)']
};
