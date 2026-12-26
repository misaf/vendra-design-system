import type {ShellConfiguration} from '../../storefront/shell/shell-contract';
import {
  createContext,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import type {StorefrontProfile} from '../../storefront/store/configuration-contract';
import type {StorefrontLocaleSettings} from '../../storefront/store/locale-settings.js';
import type {ComponentPropsWithoutRef, ReactNode} from 'react';
import Link from 'next/link';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {vfSetHydrating} from '../../platform/browser/environment.js';
import {useStorefrontSession} from '../../storefront/session/useStorefrontSession.js';
import {PageSessionContext} from '../../storefront/shell/page-lifecycle.js';
import {vfInApp} from '../../storefront/shell/routing.js';
import {StorefrontLinkContext} from '../../storefront/shell/ui/StorefrontLink';
import {VF_STORE} from '../../storefront/store/store-config.js';
import {StorefrontApiContext} from '../../storefront/session/useStorefrontApi.js';
import {StorefrontAnalyticsContext} from '../../storefront/session/useStorefrontAnalytics.js';
import {base, getStorefrontApi, initializeDemoRuntime} from './browser-runtime';
import {useTenantTheme} from './tenant-theme';

type DemoSession = ReturnType<typeof useStorefrontSession>;
type LiveSession = Pick<
  DemoSession,
  | 'lang'
  | 'localeSettings'
  | 'tenant'
  | 'routeInfo'
  | 'go'
  | 'setLang'
  | 'routerNavigate'
  | 'ready'
  | 'announcement'
> & {
  live: true;
  liveCustomerAccount: boolean;
  liveJournal: boolean;
  liveNewsletter: boolean;
  liveOrdering: boolean;
  profile?: StorefrontProfile;
  shell: ShellConfiguration;
};

export const StorefrontContext = createContext<
  | (DemoSession & {live?: false; profile?: StorefrontProfile; shell: ShellConfiguration})
  | LiveSession
  | null
>(null);

export function AppLink({href, ...props}: ComponentPropsWithoutRef<'a'>) {
  if (
    typeof href !== 'string' ||
    !href.startsWith(base + '/') ||
    !vfInApp(href) ||
    href.includes('#') ||
    props.download != null ||
    (props.target && props.target !== '_self') ||
    /\/track\/[^/?]+/.test(href)
  )
    return <a {...props} href={href} />;
  return <Link {...props} href={href.slice(base.length)} prefetch={false} />;
}

function SearchState({onAddress}: {onAddress: (url: string) => void}) {
  const pathname = usePathname();
  const search = useSearchParams();
  useLayoutEffect(() => {
    onAddress(location.pathname + location.search);
  }, [pathname, search, onAddress]);
  return null;
}

type Navigation = {replace?: boolean; scroll?: boolean; document?: boolean};

export function StorefrontSession({
  children,
  lang,
  localeSettings,
  configuredTenant,
  profile,
  shell
}: {
  children: ReactNode;
  lang: string;
  localeSettings: StorefrontLocaleSettings;
  configuredTenant: string;
  profile?: StorefrontProfile;
  shell: ShellConfiguration;
}) {
  const [storefrontTracker] = useState(initializeDemoRuntime);
  const router = useRouter();
  const pathname = usePathname();
  const values = useStorefrontSession({
    lang,
    getApi: getStorefrontApi,
    track: storefrontTracker,
    localeSettings,
    initialUrl: base + pathname,
    navigate(url: string, {replace, scroll, document}: Navigation) {
      if (document) {
        location[replace ? 'replace' : 'assign'](url);
        return;
      }
      const target = new URL(url, location.href);
      // Next.js observes the native History API for query-only changes. Update controlled inputs
      // in the same event, without fetching new route data for every keystroke or filter toggle.
      if (target.pathname === location.pathname) {
        if (target.search === location.search) return;
        history[replace ? 'replaceState' : 'pushState'](null, '', url);
        values.receiveAddress(url);
        return;
      }
      router[replace ? 'replace' : 'push'](url.slice(base.length), {scroll});
    }
  });
  useTenantTheme(values.tenant, configuredTenant, values.ready);
  const {restoreAddress} = values;
  const viewed = useRef(false);
  useEffect(
    function trackWhatsAppClicks() {
      const whatsapp = VF_STORE.whatsapp;
      if (!whatsapp) return;
      const trackContactClick = (event: MouseEvent) => {
        if (!(event.target instanceof Element)) return;
        const link = event.target.closest<HTMLAnchorElement>('a[href]');
        if (link?.href.startsWith(whatsapp)) storefrontTracker?.event('contact_whatsapp');
      };
      document.addEventListener('click', trackContactClick);
      return () => document.removeEventListener('click', trackContactClick);
    },
    [storefrontTracker]
  );
  const restore = useCallback(() => {
    vfSetHydrating(false);
    if (process.env.NODE_ENV === 'development') window.__vfDevStore = VF_STORE;
    restoreAddress(location.pathname + location.search);
  }, [restoreAddress]);
  return (
    <StorefrontContext.Provider value={{...values, profile, shell}}>
      <Suspense fallback={null}>
        <SearchState onAddress={values.receiveAddress} />
      </Suspense>
      <div id="root" inert={!values.ready}>
        <PageSessionContext.Provider value={{restore: values.ready ? undefined : restore, viewed}}>
          <StorefrontLinkContext.Provider value={AppLink}>
            <StorefrontApiContext.Provider value={getStorefrontApi}>
              <StorefrontAnalyticsContext.Provider value={storefrontTracker}>
                {children}
              </StorefrontAnalyticsContext.Provider>
            </StorefrontApiContext.Provider>
          </StorefrontLinkContext.Provider>
        </PageSessionContext.Provider>
      </div>
    </StorefrontContext.Provider>
  );
}
