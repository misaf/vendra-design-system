import type {NextRequest} from 'next/server';
import {
  browserCustomerSession,
  customerSessionCookie
} from '../../../platform/server/browser-customer-session';
import {liveOrderingEnabled, storefrontApiBase} from '../../../platform/server/catalog-mode';
import {handleBrowserOrdering} from '../../../storefront/checkout/laravel/browser-ordering';

async function ordering(request: NextRequest) {
  const apiBase = liveOrderingEnabled() ? await storefrontApiBase() : '';
  return handleBrowserOrdering(
    request,
    request.cookies.get(customerSessionCookie)?.value,
    apiBase ? browserCustomerSession() : null,
    apiBase
  );
}

export {ordering as GET, ordering as PUT, ordering as POST};
