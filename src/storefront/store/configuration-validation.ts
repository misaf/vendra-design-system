import {defineLocaleSettings} from './locale-settings.js';
import type {
  ConfigurationResult,
  StorefrontLocalization,
  StorefrontProfile
} from './configuration-contract.ts';

/** Accept the existing deployment shape as well as an explicit storefront policy. */
export function decodeLocalization(value: unknown): StorefrontLocalization {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new TypeError('Invalid storefront localization');
  const input = value as Record<string, unknown>;
  const explicit = 'enabledLocales' in input || 'defaultLocale' in input || 'multilingual' in input;
  const languages = explicit ? input.enabledLocales : input.languages;
  const defaultLanguage = explicit ? input.defaultLocale : input.defaultLanguage;
  if (
    !Array.isArray(languages) ||
    !languages.every((language): language is string => typeof language === 'string') ||
    typeof defaultLanguage !== 'string'
  )
    throw new TypeError('Invalid storefront localization');
  const settings = defineLocaleSettings({languages, defaultLanguage});
  const multilingual = settings.languages.length > 1;
  if (explicit && input.multilingual !== multilingual)
    throw new RangeError('Storefront multilingual capability must match enabled locales');
  return {
    defaultLocale: settings.defaultLanguage,
    enabledLocales: settings.languages,
    multilingual
  };
}

/** Presentation of absent or invalid profile is empty, never a fixture. */
export function publicProfile(result: ConfigurationResult<StorefrontProfile>): StorefrontProfile {
  if (result.kind === 'ready') return result.value;
  return {
    name: {},
    locality: '',
    country: '',
    mobilePhone: '',
    officePhone: '',
    email: '',
    hoursOpen: '',
    hoursClose: '',
    mapQuery: '',
    whatsappPhone: '',
    telegramUsername: '',
    instagramUsername: ''
  };
}

/** Resolve only the requested deployment key; legacy settings are explicit inputs. */
export function tenantLocalization(
  raw: string | undefined,
  store: string,
  legacy: unknown
): ConfigurationResult<StorefrontLocalization> {
  try {
    const tenants: unknown = raw ? JSON.parse(raw) : {};
    if (!tenants || typeof tenants !== 'object' || Array.isArray(tenants))
      throw new TypeError('Invalid tenant locale settings');
    const settings = Object.hasOwn(tenants, store)
      ? (tenants as Record<string, unknown>)[store]
      : legacy;
    return {kind: 'ready', value: decodeLocalization(settings)};
  } catch {
    return {kind: 'failed', reason: 'invalid'};
  }
}
