import type {StorefrontProfile, ConfigurationResult} from '../store/configuration-contract.ts';
import type {BrandAssets} from '../store/brand.js';

export interface NavigationCategory {
  name: Record<string, string>;
  slug: Record<string, string>;
}

export interface TrustSeal {
  kind: string;
  href: string;
  image: string | null;
}

type Phone = {label: string; href: string};

export interface ShellContact {
  address: string;
  hours: string;
  phone: Phone | null;
  secondaryPhone: Phone | null;
  email: string;
  directions: {app: string; label: string; href: string}[];
  whatsapp: string;
  instagram: {label: string; url: string} | null;
  telegram: string;
  tagline: string;
  findUs: string;
}

export interface ShellAnnouncement {
  text: Record<string, string>;
  mobile?: Record<string, string>;
  deliveryTokens: boolean;
}

export interface NavigationDestination {
  route: string;
  label?: Record<string, string>;
}

export interface ShellNavigation {
  header: NavigationDestination[];
  menu: NavigationDestination[];
  studio: NavigationDestination[];
  footerOrder: ('shop' | 'studio' | 'help')[];
}

export interface ShellConfiguration {
  profile: StorefrontProfile;
  contact: Record<string, ShellContact>;
  categories: ConfigurationResult<NavigationCategory[]>;
  seals: ConfigurationResult<TrustSeal[]>;
  enabledRoutes: string[];
  features: Record<string, boolean>;
  navigation: ShellNavigation;
  brandAssets: BrandAssets;
  announcement: ShellAnnouncement | null;
  policyDocuments: string[];
  consent: boolean;
  credit: {name: string; url: string} | null;
  catalog: {extendedSegments: boolean; allCategory?: string; examples: boolean};
  fixtureBagCount?: number;
}

export interface ShellProvider {
  read(): Promise<ShellConfiguration>;
}
