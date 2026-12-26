import type {ConfigurationResult, StorefrontProfile} from '../store/configuration-contract.ts';
import type {StorefrontLocaleSettings} from '../store/locale-settings.js';
import type {ShellProvider} from './shell-contract.ts';
import {publicShellConfiguration, type ShellAvailability} from './public-shell-configuration.ts';
import {navigationCategories, storefrontTrustSeals} from './shell-validation.ts';

async function readCollection<T>(
  read: () => Promise<unknown>,
  decode: (value: unknown) => T[]
): Promise<ConfigurationResult<T[]>> {
  let payload: unknown;
  try {
    payload = await read();
  } catch {
    return {kind: 'failed', reason: 'unavailable'};
  }
  try {
    const value = decode(payload);
    return value.length ? {kind: 'ready', value} : {kind: 'empty'};
  } catch {
    return {kind: 'failed', reason: 'invalid'};
  }
}

export function createPublicShellProvider({
  settings,
  profile,
  capabilities,
  readCategories,
  readSeals
}: {
  settings: StorefrontLocaleSettings;
  profile: StorefrontProfile;
  capabilities: ShellAvailability;
  readCategories: () => Promise<unknown>;
  readSeals: () => Promise<unknown>;
}): ShellProvider {
  return {
    async read() {
      const [categories, seals] = await Promise.all([
        readCollection(readCategories, navigationCategories),
        readCollection(readSeals, storefrontTrustSeals)
      ]);
      return publicShellConfiguration(settings, profile, capabilities, categories, seals);
    }
  };
}
