'use client';

import {usePathname} from 'next/navigation';
import {createContext, useContext} from 'react';
import type {StorefrontLocaleSettings} from '../../storefront/store/locale-settings.js';
import type {ReactNode} from 'react';
import {vfLanguage, vfLocale, vfLocalize} from '../../storefront/store/store-config.js';

const LiveCatalogContext = createContext<StorefrontLocaleSettings | null>(null);

export function useLiveCatalog() {
  return useContext(LiveCatalogContext);
}

function useLiveLocale(settings: StorefrontLocaleSettings | null) {
  const pathname = usePathname();
  return vfLanguage(pathname.split('/')[1], settings ?? undefined);
}

export function LiveCatalogDocument({
  children,
  localeSettings
}: {
  children: ReactNode;
  localeSettings: StorefrontLocaleSettings;
}) {
  const lang = useLiveLocale(localeSettings);
  return (
    <html lang={lang} dir={vfLocale(lang).dir} data-lang={lang}>
      <head>
        <meta name="robots" content="noindex" />
      </head>
      <body>
        <LiveCatalogContext.Provider value={localeSettings}>{children}</LiveCatalogContext.Provider>
      </body>
    </html>
  );
}

export function LiveCatalogNotFound() {
  const settings = useLiveCatalog() ?? undefined;
  const lang = useLiveLocale(settings ?? null);
  return (
    <main className="vf-live-catalog">
      <h1>
        {vfLocalize(
          {fa: 'صفحه پیدا نشد', en: 'Page not found', ar: 'الصفحة غير موجودة'},
          lang,
          settings
        )}
      </h1>
    </main>
  );
}
