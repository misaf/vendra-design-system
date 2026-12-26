import {defaultShellNavigation} from './navigation-settings.ts';
import type {
  ShellConfiguration,
  ShellContact,
  NavigationCategory,
  TrustSeal
} from './shell-contract.ts';
import type {StorefrontProfile, ConfigurationResult} from '../store/configuration-contract.ts';
import type {StorefrontLocaleSettings} from '../store/locale-settings.js';
import {profileDetails} from '../store/profile-presentation.ts';
import {publicProfile} from '../store/configuration-validation.ts';
import {storefrontLocale} from '../store/locale-settings.js';

export interface ShellAvailability {
  journal: boolean;
  newsletter: boolean;
  account: boolean;
  ordering: boolean;
  saved: boolean;
  tracking: boolean;
}

export function publicShellConfiguration(
  settings: StorefrontLocaleSettings,
  profile: StorefrontProfile = publicProfile({kind: 'empty'}),
  capabilities: ShellAvailability,
  categories: ConfigurationResult<NavigationCategory[]> = {kind: 'empty'},
  seals: ConfigurationResult<TrustSeal[]> = {kind: 'empty'}
): ShellConfiguration {
  const contact: Record<string, ShellContact> = Object.fromEntries(
    settings.languages.map(lang => [
      lang,
      {
        ...profileDetails(profile, lang, storefrontLocale(lang)?.tag || lang),
        tagline: '',
        findUs: ''
      }
    ])
  );
  const enabledRoutes = ['home', 'shop', 'search', 'product', 'faq', 'contact'];
  if (capabilities.journal) enabledRoutes.push('journal', 'post');
  if (capabilities.account) enabledRoutes.push('account', 'signin');
  if (capabilities.ordering) enabledRoutes.push('bag', 'checkout');
  if (capabilities.saved) enabledRoutes.push('saved');
  if (capabilities.tracking) enabledRoutes.push('track');
  return {
    profile,
    contact,
    categories,
    seals,
    enabledRoutes,
    features: {
      journal: capabilities.journal,
      newsletter: capabilities.newsletter,
      weddings: false,
      promoCodes: false,
      sameDay: false,
      reminders: false
    },
    navigation: defaultShellNavigation(),
    brandAssets: {},
    announcement: null,
    policyDocuments: [],
    // The existing Laravel session has no configured analytics/consent collector.
    consent: false,
    credit: null,
    catalog: {extendedSegments: true, examples: false}
  };
}
