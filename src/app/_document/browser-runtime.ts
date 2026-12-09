import {vfApplyTvMode} from '../../platform/browser/tv.js';
import {vfConfigureRendering, vfSetHydrating} from '../../platform/browser/environment.js';
import {vfCreateApi, type VfApi} from '../../platform/browser/integrations/api.js';
import {vfCreateTracker} from '../../platform/browser/integrations/analytics.js';
import {vfPayment} from '../../storefront/checkout/payments.js';

export const base = process.env.NEXT_PUBLIC_VF_BASE_PATH ?? '';
vfConfigureRendering(base + '/', Number(process.env.NEXT_PUBLIC_VF_RENDER_TIME));

let api: VfApi | null = null;
export const getStorefrontApi = () => api;
let tracker: ReturnType<typeof vfCreateTracker> | null = null;

export function initializeDemoRuntime() {
  if (typeof window === 'undefined' || window.__vfRuntime) return tracker;
  tracker = vfCreateTracker();
  api = vfCreateApi();
  // Keep the QA bridge able to configure or replace the client between interactions.
  window.__vfRuntime = {
    track: tracker,
    payment: vfPayment,
    get api() {
      return api;
    },
    set api(client) {
      api = client;
    }
  };
  vfSetHydrating(true);
  vfApplyTvMode();
  return tracker;
}
