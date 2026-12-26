/** Public store data, independent of transport, environment and React. */
export interface StorefrontProfile {
  name: Record<string, string>;
  locality: string;
  country: string;
  mobilePhone: string;
  officePhone: string;
  email: string;
  hoursOpen: string;
  hoursClose: string;
  mapQuery: string;
  whatsappPhone: string;
  telegramUsername: string;
  instagramUsername: string;
}

export interface StorefrontLocalization {
  defaultLocale: string;
  enabledLocales: string[];
  multilingual: boolean;
}

export type ConfigurationResult<T> =
  | {kind: 'ready'; value: T}
  | {kind: 'empty'}
  | {kind: 'disabled'}
  | {kind: 'unsupported'}
  | {kind: 'unauthorized'}
  | {kind: 'failed'; reason: 'invalid' | 'unavailable'};

export interface StoreConfiguration {
  profile: ConfigurationResult<StorefrontProfile>;
  localization: ConfigurationResult<StorefrontLocalization>;
}

export interface StoreConfigurationProvider {
  read(store: string): StoreConfiguration;
}
