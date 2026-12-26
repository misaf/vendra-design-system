'use client';

import type {ShellConfiguration} from '../../storefront/shell/shell-contract';

import {usePathname} from 'next/navigation';
import type {StorefrontProfile} from '../../storefront/store/configuration-contract';
import type {StorefrontLocaleSettings} from '../../storefront/store/locale-settings.js';
import type {ReactNode} from 'react';
import {VF_TENANT_SLUGS} from '../../../.generated/tenant-slugs.js';
import {vfReadRoute} from '../../storefront/shell/routing.js';
import {vfDefaultLanguage, vfLocale} from '../../storefront/store/store-config.js';
import {base} from './browser-runtime';
import {StorefrontSession} from './StorefrontSession';
import {LiveStorefrontSession} from './LiveStorefrontSession';
import {tenantThemeBase} from './tenant-theme';

// Keep the session above the language segment so pending checkout and navigation state
// survive switching languages through the App Router.
export function StorefrontDocument({
  children,
  tenant,
  localeSettings,
  live,
  liveJournal,
  liveCustomerAccount,
  liveNewsletter,
  liveWishlist,
  liveOrdering,
  profile,
  shell
}: {
  children: ReactNode;
  tenant: string;
  live: boolean;
  liveJournal: boolean;
  liveCustomerAccount: boolean;
  liveNewsletter: boolean;
  liveWishlist: boolean;
  liveOrdering: boolean;
  profile?: StorefrontProfile;
  shell: ShellConfiguration;
  localeSettings: StorefrontLocaleSettings;
}) {
  const pathname = usePathname();
  const route = vfReadRoute(base + pathname, localeSettings, live);
  const lang = 'lang' in route && typeof route.lang === 'string' ? route.lang : '';
  const locale = vfLocale(lang || vfDefaultLanguage(localeSettings), localeSettings);
  const Session = live ? LiveStorefrontSession : StorefrontSession;
  return (
    <html lang={locale.code} dir={locale.dir} data-lang={locale.code} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => {
  const root = document.documentElement;
  try {
    const consent = localStorage.getItem('vf-consent');
    if (consent === 'essential' || consent === 'all' || sessionStorage.getItem('vf-consent-dismissed') === '1')
      root.setAttribute('data-vf-consent-known', '');
  } catch {}
  if (${JSON.stringify(live)}) return;
  const tenant = new URLSearchParams(location.search).get('tenant');
  if (tenant === ${JSON.stringify(tenant)} || !${JSON.stringify(VF_TENANT_SLUGS)}.includes(tenant)) return;
  root.setAttribute('data-vf-tenant-loading', 'initial');
  const preload = document.createElement('link');
  preload.rel = 'preload';
  preload.as = 'style';
  preload.href = ${JSON.stringify(tenantThemeBase)} + tenant + '.css';
  document.head.appendChild(preload);
  window.addEventListener('load', () => {
    setTimeout(() => {
      if (root.getAttribute('data-vf-tenant-loading') === 'initial')
        root.removeAttribute('data-vf-tenant-loading');
    }, 2500);
  }, {once: true});
})();`
          }}
        />
        {tenant !== 'default' && (
          <link
            id="vf-configured-tenant-css"
            rel="stylesheet"
            href={tenantThemeBase + tenant + '.css'}
          />
        )}
      </head>
      <body>
        <Session
          lang={locale.code}
          localeSettings={localeSettings}
          configuredTenant={tenant}
          liveJournal={liveJournal}
          liveCustomerAccount={liveCustomerAccount}
          liveNewsletter={liveNewsletter}
          liveWishlist={liveWishlist}
          liveOrdering={liveOrdering}
          profile={profile}
          shell={shell}
        >
          {children}
        </Session>
      </body>
    </html>
  );
}
