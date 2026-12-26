import 'server-only';
import {createStorefrontLaravelHttp} from '../laravel-http';
import {loadLiveCategories} from '../../../storefront/catalog/laravel/catalog.mjs';
import {createPublicShellProvider} from '../../../storefront/shell/public-shell-provider.ts';
import type {ShellAvailability} from '../../../storefront/shell/public-shell-configuration.ts';
import type {StorefrontProfile} from '../../../storefront/store/configuration-contract.ts';
import type {StorefrontLocaleSettings} from '../../../storefront/store/locale-settings.js';

export function createLaravelShellProvider({
  apiBase,
  settings,
  profile,
  capabilities
}: {
  apiBase: string;
  settings: StorefrontLocaleSettings;
  profile: StorefrontProfile;
  capabilities: ShellAvailability;
}) {
  const http = createStorefrontLaravelHttp({apiBase, lang: settings.defaultLanguage});
  return createPublicShellProvider({
    settings,
    profile,
    capabilities,
    readCategories: () => loadLiveCategories(http, false),
    readSeals: () => http.request('/api/storefront/settings')
  });
}
