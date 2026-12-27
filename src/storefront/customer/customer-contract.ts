import type {CatalogProduct} from '../catalog/catalog-contract.ts';

export type CustomerIdentity = {id: string | number; email?: string; phone?: string};
export type CustomerAccess =
  | {kind: 'customer'; customer: CustomerIdentity; expiresAt?: string}
  | {kind: 'guest' | 'loading' | 'unavailable'};
export type PublicCustomerIdentity = {id: number; email: string; expiresAt: string};
export type Credentials = {email: string; password: string};
export type CustomerActionResult = {
  kind: 'accepted' | 'invalid' | 'limited' | 'changed' | 'unavailable';
};

export type SignInStep = 'phone' | 'code' | 'complete' | 'credentials';
export type CredentialControls = {
  emailLabel: string;
  passwordLabel: string;
  submitLabel: string;
  pending: boolean;
  error?: string;
  submit: (input: Credentials) => void;
};
export type AccountCapability =
  | 'orders'
  | 'saved'
  | 'addresses'
  | 'reminders'
  | 'profile'
  | 'balance';
export type AccountAccessModel = {
  identity: CustomerAccess;
  capabilities: readonly AccountCapability[];
  signOut?: {label: string; pending?: boolean; onClick: () => void};
  error?: string;
  retry?: () => void;
  signIn?: {label: string; href: string};
};

export type SavedItem = {id: number; sellableId: number};
export type WishlistSnapshot = {
  customerId: number;
  expiresAt: string;
  items: SavedItem[];
  products?: Record<number, CatalogProduct>;
};
export type WishlistState =
  | ({kind: 'ready'} & WishlistSnapshot)
  | {kind: 'loading' | 'guest' | 'failed'};
export type SavedCardAction =
  | {kind: 'add'; label: string; ariaLabel: string; onAdd: () => void}
  | {kind: 'size'; label: string; ariaLabel: string; href: string}
  | {kind: 'unavailable'; label: string};
export type SavedCard = Omit<CatalogProduct, 'id' | 'price'> & {
  id: string | number;
  price?: string;
  href?: string;
  remove: () => void;
  action?: SavedCardAction;
};
export type SavedPageModel = {
  state: 'ready' | 'loading' | 'guest' | 'failed' | 'unsupported';
  items: SavedCard[];
  pending: boolean;
  retry?: () => void;
};
