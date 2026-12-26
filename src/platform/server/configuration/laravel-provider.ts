import type {
  ConfigurationResult,
  StoreConfigurationProvider,
  StorefrontProfile
} from '../../../storefront/store/configuration-contract.ts';
import {tenantLocalization} from '../../../storefront/store/configuration-validation.ts';

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new TypeError('Expected a storefront configuration object');
  return value as Record<string, unknown>;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Decode the existing Laravel provisioning allowlist. Extra fields are ignored. */
function decodeProfile(value: unknown): StorefrontProfile {
  const input = record(value);
  const address = record(input.address ?? {});
  const contact = record(input.contact ?? {});
  const social = record(input.social ?? {});
  const name = Object.fromEntries(
    Object.entries(record(input.name ?? {}))
      .filter(([locale, name]) => /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(locale) && text(name))
      .map(([locale, name]) => [locale, text(name)])
  );
  return {
    name,
    locality: text(address.locality),
    country: text(address.country),
    mobilePhone: text(contact.mobilePhone),
    officePhone: text(contact.officePhone),
    email: text(contact.email),
    hoursOpen: text(contact.hoursOpen),
    hoursClose: text(contact.hoursClose),
    mapQuery: text(contact.mapQuery),
    whatsappPhone: text(social.whatsappPhone),
    telegramUsername: text(social.telegramUsername),
    instagramUsername: text(social.instagramUsername)
  };
}

function laravelProfile(raw?: string): ConfigurationResult<StorefrontProfile> {
  if (!raw) return {kind: 'empty'};
  try {
    return {kind: 'ready', value: decodeProfile(JSON.parse(raw))};
  } catch {
    return {kind: 'failed', reason: 'invalid'};
  }
}

/** Inputs are the trusted deployment snapshot, scoped by the composing server. */
export function createLaravelStoreConfigurationProvider({
  store,
  profile,
  locales,
  legacyLocales
}: {
  store: string;
  profile?: string;
  locales?: string;
  legacyLocales: unknown;
}): StoreConfigurationProvider {
  return {
    read(requestedStore) {
      if (requestedStore !== store)
        return {profile: {kind: 'unauthorized'}, localization: {kind: 'unauthorized'}};
      return {
        profile: laravelProfile(profile),
        localization: tenantLocalization(locales, store, legacyLocales)
      };
    }
  };
}
