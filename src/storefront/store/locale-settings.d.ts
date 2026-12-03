import type {LocaleConfig, Locales} from '../../design-system/utils/locales.js';

export interface StorefrontLocaleSettings {
  languages: string[];
  defaultLanguage: string;
}

export const storefrontLocales: Locales;
export const localLocaleSettings: StorefrontLocaleSettings;
export function storefrontLocale(code: string): LocaleConfig | undefined;
export function defineLocaleSettings(settings: StorefrontLocaleSettings): StorefrontLocaleSettings;
export function localize<T>(
  table: Record<string, T> | undefined | null,
  locale: string,
  fallback?: string
): T | undefined;
