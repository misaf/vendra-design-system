import {defaultShellNavigation} from './navigation-settings.ts';
import {VF_STORE, vfFeatures, vfLocalize} from '../store/store-config.js';
import {VF_API_PRODUCT_CATEGORIES} from '../catalog/product-categories.js';
import {VF_CATEGORY_COPY} from '../catalog/categories.js';
import {vfDirections} from '../delivery/location.js';
import {vfHoursText} from '../store/store-hours.js';
import {vfBrand} from '../store/brand.js';
import {VF_POLICIES} from '../content/policy-documents.js';
import {VF_ROUTES, vfRouteOffered} from './routing.js';
import type {ShellConfiguration, ShellContact, TrustSeal} from './shell-contract.ts';
import type {StorefrontLocaleSettings} from '../store/locale-settings.js';
import type {StorefrontProfile} from '../store/configuration-contract.ts';
import {publicProfile} from '../store/configuration-validation.ts';

export function sampleShellConfiguration(
  settings: StorefrontLocaleSettings,
  tenant: string,
  profile: StorefrontProfile = {...publicProfile({kind: 'empty'}), name: VF_STORE.brand}
): ShellConfiguration {
  const features = vfFeatures();
  const contact: Record<string, ShellContact> = Object.fromEntries(
    settings.languages.map(lang => [
      lang,
      {
        phone: {label: VF_STORE.phoneLabel, href: 'tel:' + VF_STORE.phone},
        secondaryPhone: null,
        address: vfLocalize(VF_STORE.address, lang, settings) || '',
        hours: vfHoursText(lang),
        email: VF_STORE.email || '',
        directions: vfDirections(VF_STORE.studio, lang),
        whatsapp: VF_STORE.whatsapp || '',
        instagram: VF_STORE.instagram,
        telegram: '',
        tagline: vfLocalize(VF_STORE.tagline, lang, settings) || '',
        findUs: vfLocalize(VF_STORE.findUs, lang, settings) || ''
      }
    ])
  );
  const announcement = VF_STORE.announcement;
  const {mobile, ...text} = announcement || {};
  const categories = ['bouquets', 'boxes', 'orchids', 'bridal'].flatMap(id => {
    const category = VF_API_PRODUCT_CATEGORIES.find(item => item.slug.en === id && item.active);
    if (!category) return [];
    return [
      {
        name: {...category.name, ar: VF_CATEGORY_COPY.ar[id as keyof typeof VF_CATEGORY_COPY.ar]},
        // Demo URLs have always used the stable English category identifiers.
        slug: Object.fromEntries(settings.languages.map(lang => [lang, id]))
      }
    ];
  });
  return {
    profile,
    contact,
    categories: {kind: 'ready', value: categories},
    seals: {kind: 'ready', value: VF_STORE.trustSeals as TrustSeal[]},
    enabledRoutes: VF_ROUTES.filter(route => vfRouteOffered(route, features)),
    features,
    navigation: {
      ...defaultShellNavigation(),
      header: ['shop', 'weddings', 'journal'].map(route => ({route}))
    },
    brandAssets: vfBrand(tenant),
    announcement: announcement ? {text, mobile, deliveryTokens: true} : null,
    policyDocuments: [...VF_POLICIES],
    consent: true,
    credit: VF_STORE.credit,
    catalog: {extendedSegments: false, allCategory: 'all', examples: true},
    fixtureBagCount: 2
  };
}
