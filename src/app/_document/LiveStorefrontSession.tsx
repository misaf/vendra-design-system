import type {ShellConfiguration} from '../../storefront/shell/shell-contract';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {useRef, useTransition, type ReactNode} from 'react';
import {vfInApp, vfReadRoute, vfRouteUrl} from '../../storefront/shell/routing.js';
import {PageSessionContext} from '../../storefront/shell/page-lifecycle.js';
import {StorefrontLinkContext} from '../../storefront/shell/ui/StorefrontLink';
import {localizedNavigationText} from '../../storefront/shell/navigation-settings';
import {vfLocalize} from '../../storefront/store/store-config.js';
import type {StorefrontProfile} from '../../storefront/store/configuration-contract';
import type {StorefrontLocaleSettings} from '../../storefront/store/locale-settings.js';
import {AppLink, StorefrontContext} from './StorefrontSession';
import {LiveWishlist} from '../../storefront/customer/saved/LiveWishlist';
import {LiveBagCount} from '../../storefront/cart/LiveBagCount';
import {base} from './browser-runtime';

export function LiveStorefrontSession({
  children,
  lang,
  localeSettings,
  configuredTenant,
  liveJournal,
  liveCustomerAccount,
  liveNewsletter,
  liveWishlist,
  liveOrdering,
  profile,
  shell
}: {
  children: ReactNode;
  lang: string;
  localeSettings: StorefrontLocaleSettings;
  configuredTenant: string;
  liveJournal: boolean;
  liveCustomerAccount: boolean;
  liveNewsletter: boolean;
  liveWishlist: boolean;
  liveOrdering: boolean;
  profile?: StorefrontProfile;
  shell: ShellConfiguration;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const routeInfo = vfReadRoute(
    base + pathname + (search ? '?' + search : ''),
    localeSettings,
    true
  );
  const viewed = useRef(false);
  const [pending, startTransition] = useTransition();
  const announcement = pending
    ? vfLocalize(
        {en: 'Loading page', fa: 'در حال بارگذاری صفحه', ar: 'جارٍ تحميل الصفحة'},
        lang,
        localeSettings
      )
    : '';

  function navigate(href: string, replace = false) {
    const target = new URL(href, location.href);
    if (!vfInApp(target) || target.hash) {
      location.assign(target.href);
      return;
    }
    const method = replace ? 'replace' : 'push';
    if (target.href === location.href) return;
    startTransition(() => router[method](href.slice(base.length)));
  }

  const content = liveWishlist ? (
    <LiveWishlist
      locale={routeInfo.view === 'saved' || routeInfo.view === 'account' ? lang : undefined}
    >
      {children}
    </LiveWishlist>
  ) : (
    children
  );

  return (
    <StorefrontContext.Provider
      value={{
        live: true,
        liveJournal,
        liveCustomerAccount,
        liveNewsletter,
        liveOrdering,
        profile,
        shell,
        ready: true,
        routeInfo,
        lang,
        tenant: configuredTenant,
        localeSettings,
        announcement,
        go: (route, replace) => navigate(vfRouteUrl(route), replace),
        setLang(language) {
          const currentCategory =
            'cat' in routeInfo && typeof routeInfo.cat === 'string' ? routeInfo.cat : undefined;
          const selected =
            routeInfo.view === 'shop' && currentCategory && shell.categories.kind === 'ready'
              ? shell.categories.value.find(category =>
                  Object.values(category.slug).includes(currentCategory)
                )
              : undefined;
          const cat = selected
            ? localizedNavigationText(selected.slug, language, localeSettings.defaultLanguage) ||
              currentCategory
            : currentCategory;
          navigate(vfRouteUrl({...routeInfo, lang: language, cat}), true);
        },
        routerNavigate: navigate
      }}
    >
      <div id="root" aria-busy={pending || undefined}>
        <PageSessionContext.Provider value={{viewed}}>
          <StorefrontLinkContext.Provider value={AppLink}>
            {liveOrdering ? <LiveBagCount key={configuredTenant}>{content}</LiveBagCount> : content}
          </StorefrontLinkContext.Provider>
        </PageSessionContext.Provider>
      </div>
    </StorefrontContext.Provider>
  );
}
