import {vfTenant} from '../../platform/tenant/tenant.js';
import {sampleShellConfiguration} from './sample-shell-configuration.ts';
import {publicShellConfiguration} from './public-shell-configuration.ts';

// Standalone source previews predate the session provider. A legacy live caller
// receives only its supplied public fields and available integrations.
export function legacyShellConfiguration(props, settings, tenant) {
  if (!props.live) return sampleShellConfiguration(settings, vfTenant(tenant), props.profile);
  return publicShellConfiguration(settings, props.profile, {
    journal: !!props.liveJournal,
    newsletter: !!props.liveNewsletter,
    account: !!props.liveCustomerAccount,
    ordering: !!props.liveOrdering,
    saved: !!props.liveWishlist,
    tracking: false
  });
}
