import {vfApplyTvMode} from '../../platform/browser/tv.js';
import {vfConfigureRendering, vfSetHydrating} from '../../platform/browser/environment.js';
import {vfRuntime} from '../../platform/browser/runtime.js';
import {vfInstallRuntime} from '../../platform/browser/integrations/runtime.js';

export const base = process.env.NEXT_PUBLIC_VF_BASE_PATH ?? '';
vfConfigureRendering(base + '/', Number(process.env.NEXT_PUBLIC_VF_RENDER_TIME));

if (typeof window !== 'undefined') {
  vfInstallRuntime();
  window.__vfRuntime = vfRuntime;
  vfSetHydrating(true);
  vfApplyTvMode();
}
