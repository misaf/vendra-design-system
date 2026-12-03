import {redirect} from 'next/navigation';
import {loadLocaleSettings} from '../platform/locale/server-settings';
import {VF_STORE} from '../storefront/store/store-config.js';

export default async function Index() {
  // The static host receives a redirect document from finish-export.mjs.
  if (process.env.NEXT_PUBLIC_VF_NEXT_EXPORT === 'true') return null;
  const {defaultLanguage} = await loadLocaleSettings(VF_STORE.tenant);
  redirect('/' + defaultLanguage + '/');
}
