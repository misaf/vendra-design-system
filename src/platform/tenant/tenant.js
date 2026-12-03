import {VF_TENANT_SLUGS} from '../../../.generated/tenant-slugs.js';
import {VF_STORE} from '../../storefront/store/store-config.js';
import {vfLocation, vfOnServer} from '../browser/environment.js';

// Resolve the page selection, the preview URL, or the configured default tenant.
export function vfTenant(tenant = '') {
  if (VF_TENANT_SLUGS.includes(tenant)) return tenant;
  const asked = vfOnServer() ? null : vfLocation().searchParams.get('tenant');
  if (asked && VF_TENANT_SLUGS.includes(asked)) return asked;
  return VF_TENANT_SLUGS.includes(VF_STORE.tenant) ? VF_STORE.tenant : 'default';
}
