import type {Photo} from '../../design-system/components/Picture/Picture.d.ts';
import type {ContentInline} from './components/content-inline.ts';
export type {ContentInline} from './components/content-inline.ts';

export type ContentResult<T> =
  | {kind: 'found'; value: T}
  | {kind: 'missing' | 'unavailable' | 'unsupported'};

export type JournalCategory = {id: string; label: string};
export type JournalStory = {
  slug: string;
  title: string;
  excerpt: string;
  image?: Photo;
  category?: JournalCategory;
  createdAt?: string;
};
export type JournalBlock =
  | {paragraph: true; value: string; inline?: ContentInline[]}
  | {heading: true; value: string; inline?: ContentInline[]}
  | {quote: true; value: string; inline?: ContentInline[]}
  | {tips: true; value: string[]; ordered: boolean}
  | {image: true; photo: Photo; caption?: string};
export type JournalArticle = JournalStory & {slugs: Record<string, string>; blocks: JournalBlock[]};

export type JournalCard = JournalStory & {href: string; meta?: string; searchText: string};
export type JournalListing = {
  categories: JournalCategory[];
  stories: JournalCard[];
  heading?: {hA: string; hB: string; eb: string};
};
export type ArticleContent = {
  story: JournalCard;
  slugs?: Record<string, string>;
  intro?: string;
  cover?: Photo;
  blocks: JournalBlock[];
  classic?: {image?: Photo; before: string[]; quote: string; heading: string; after: string[]};
  shopLabel?: string;
  related: JournalCard[];
  products: {
    href: string;
    name: string;
    price: string;
    stock?: import('../../design-system/utils/stock.d.ts').Stock;
    images: Photo[];
  }[];
};

export type FaqGroup = {
  id: string;
  title: string;
  open?: string;
  items: {id: string; title: string; content: string; inline?: ContentInline[]}[];
};
export type FaqResult = {kind: 'found'; groups: FaqGroup[]} | {kind: 'unavailable'};
export type FaqModel = {
  result: FaqResult;
  preserveLineBreaks: boolean;
  sampleNotice?: string;
};

export type PolicySection = {
  id: string;
  href: string;
  title: string;
  paras: {text: string}[];
  hasItems: boolean;
  items: {text: string}[];
};
export type PolicyDocument = {
  title: string;
  intro: string;
  updatedIso?: string;
  updatedText?: string;
  sections: PolicySection[];
};
export type PolicyModel = {document: PolicyDocument; notice?: {title: string; body: string}};
export type WeddingsContent = {
  gallery: Photo[];
  services: {icon: string; title: string; body: string; price?: string}[];
  process: string[];
};

export type InquiryInput = {name: string; email: string; phone: string | null; message: string};
export type InquiryResult =
  | {kind: 'accepted' | 'preview' | 'unavailable'}
  | {kind: 'rejected'; error: unknown; limited?: boolean};
export type InquiryAction = {
  required: {name: boolean; email: boolean; phoneOrEmail: boolean};
  submit(input: InquiryInput): Promise<InquiryResult>;
};

export type ContactRow = {
  icon: string;
  label: string;
  value: string;
  details?: string[];
  status?: {open: boolean; text: string};
};
export type ContactDirection = {app: string; label: string; href: string};
export type ContactDetails = {
  rows: ContactRow[];
  directions: ContactDirection[];
  phoneHref?: string;
  waHref?: string;
  instagram?: {label: string; url: string} | null;
  map?: {location: {lat: number; lng: number}; label: string; title: string};
};
