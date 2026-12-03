import {createContext, useContext} from 'react';
import {vfOnServer} from '../../platform/browser/environment.js';
import {VF_STORE} from '../store/store-config.js';

/** @typedef {import('../../platform/browser/integrations/api.js').VfApi} VfApi */
/** @typedef {() => VfApi | null} GetStorefrontApi */

export const StorefrontApiContext = createContext(/** @type {GetStorefrontApi} */ (() => null));

export function useStorefrontApi() {
  return useContext(StorefrontApiContext);
}

/** @param {VfApi | null} api */
export function vfLiveStore(api) {
  // Prerender and the first hydration render use the same build configuration.
  return vfOnServer() ? !!VF_STORE.apiBase : !!api?.live;
}
