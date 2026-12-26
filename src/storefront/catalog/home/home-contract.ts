import type {Photo} from '../../../design-system/components/Picture/Picture.d.ts';
import type {ProductCardProps} from '../../../design-system/components/ProductCard/ProductCard.d.ts';
import type {ConfigurationResult} from '../../store/configuration-contract.ts';

export const HOME_SECTIONS = [
  'categories',
  'featured',
  'occasions',
  'studio',
  'weddings',
  'journal',
  'newsletter'
] as const;
export type HomeSectionId = (typeof HOME_SECTIONS)[number];

export interface HomeSectionSetting {
  id: HomeSectionId;
  visible: boolean;
  heading?: Record<string, string>;
}

export interface HomeProduct {
  id: string;
  laravelId?: number;
  name: string;
  nameKind?: ProductCardProps['nameKind'];
  images: Photo[];
  price: string;
  stock?: ProductCardProps['stock'];
  sub?: string;
  badge?: string;
  tracking?: {id: string; cat: string; price: number | null};
}

export interface HomeCategory {
  slug: string;
  label: string;
  image?: Photo;
}

export interface HomeOccasion {
  id: string;
  label: string;
  count: number;
  image?: Photo;
}

export interface HomeStory {
  slug: string;
  title: string;
  excerpt: string;
  image?: Photo;
  meta?: string;
  createdAt?: string;
}

export interface HomeModel {
  sections: HomeSectionSetting[];
  categories: ConfigurationResult<HomeCategory[]>;
  featured: ConfigurationResult<HomeProduct[]>;
  studio: ConfigurationResult<HomeProduct[]>;
  occasions: ConfigurationResult<HomeOccasion[]>;
  weddings: ConfigurationResult<{destination: 'weddings'}>;
  journal: ConfigurationResult<HomeStory[]>;
  newsletter: ConfigurationResult<{confirmation: 'preview' | 'subscription'}>;
  featuredKind: 'ready-to-send' | 'featured';
  studioKind: 'studio' | 'catalog';
  journalKind: 'studio' | 'journal';
  saved: 'local' | 'customer' | 'unsupported';
  structuredData?: unknown[];
}

export interface HomeProvider {
  read(): Promise<HomeModel>;
}

export type NewsletterOutcome =
  | {kind: 'accepted'; confirmation: 'preview' | 'subscription'}
  | {kind: 'invalid' | 'limited' | 'failed' | 'unsupported'};

export interface HomeActions {
  favorite(product: HomeProduct): Pick<ProductCardProps, 'favoriteDisabled'> & {
    fav?: boolean;
    toggleFav?: () => void;
  };
  newsletter: {
    initial(): {email: string; confirmed: string; confirmation: 'preview' | 'subscription'};
    submit(email: string): Promise<NewsletterOutcome>;
  };
}
