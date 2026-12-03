import {vfApplyTvMode} from '../../platform/browser/tv.js';
import {vfConfigureRendering, vfSetHydrating} from '../../platform/browser/environment.js';
import {vfCreateApi, type VfApi} from '../../platform/browser/integrations/api.js';
import {vfRuntime} from '../../platform/browser/runtime.js';
import {vfInstallRuntime} from '../../platform/browser/integrations/runtime.js';

export const base = process.env.NEXT_PUBLIC_VF_BASE_PATH ?? '';
vfConfigureRendering(base + '/', Number(process.env.NEXT_PUBLIC_VF_RENDER_TIME));

let api: VfApi | null = null;
export const getStorefrontApi = () => api;

if (typeof window !== 'undefined') {
  vfInstallRuntime();
  api = vfCreateApi();
  // Keep the QA bridge able to configure or replace the client between interactions.
  window.__vfRuntime = {
    ...vfRuntime,
    get api() {
      return api;
    },
    set api(client) {
      api = client;
    }
  };
  vfSetHydrating(true);
  vfApplyTvMode();
}
