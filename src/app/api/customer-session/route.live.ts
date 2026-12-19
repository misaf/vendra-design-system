import type {NextRequest} from 'next/server';
import {
  browserCustomerSession,
  customerSessionCookie,
  handleBrowserCustomerSession
} from '../../../platform/server/browser-customer-session';

function session(request: NextRequest) {
  return handleBrowserCustomerSession(
    request,
    request.cookies.get(customerSessionCookie)?.value,
    browserCustomerSession()
  );
}

export {session as POST, session as GET, session as DELETE};
