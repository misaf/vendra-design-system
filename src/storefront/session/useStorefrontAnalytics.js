import {createContext, useContext} from 'react';

/** @typedef {import('../../platform/browser/integrations/analytics.js').VfTracker} VfTracker */

export const StorefrontAnalyticsContext = createContext(/** @type {VfTracker | null} */ (null));

export function useStorefrontAnalytics() {
  return useContext(StorefrontAnalyticsContext);
}
