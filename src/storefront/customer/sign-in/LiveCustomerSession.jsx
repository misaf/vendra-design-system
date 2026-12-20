'use client';

import React, {useContext, useEffect, useState} from 'react';
import {Button} from '../../../design-system/components/Button/Button.jsx';
import {Input} from '../../../design-system/components/Input/Input.jsx';
import {vfAssetBase} from '../../../platform/browser/environment.js';
import {LiveOrders} from '../../orders/customer-orders/LiveOrders.jsx';
import {StorefrontPageContext} from '../../session/page-context';
import {Shell} from '../../shell/components/Shell.jsx';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';

export function LiveCustomerSession({session, view, copy, orderHistory = false}) {
  const props = useContext(StorefrontPageContext);
  const shell = vfShellNavigation(props, view);
  const vfAnnouncement = useStorefrontPage(props, view);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(null);
  const endpoint = vfAssetBase() + 'api/customer-session/';
  const signIn = view === 'signin';

  useEffect(() => {
    if (session?.kind === 'rejected') {
      // The endpoint clears the cookie only if Laravel still rejects the current ID.
      fetch(endpoint, {cache: 'no-store'}).catch(() => {});
    }
  }, [endpoint, session?.kind]);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setFailure(null);
    try {
      const response = await fetch(endpoint, {
        method: signIn ? 'POST' : 'DELETE',
        ...(signIn && {
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({email: fields.get('email'), password: fields.get('password')})
        })
      });
      if (response.status === 204) {
        location.replace(signIn ? shell.href.account : shell.href.signin);
        return;
      }
      setFailure(
        response.status === 429
          ? copy.limited
          : [401, 422].includes(response.status)
            ? copy.invalid
            : copy.unavailable
      );
    } catch {
      setFailure(copy.unavailable);
    }
    setBusy(false);
  }

  return (
    <Shell
      v={{...shell, vfAnnouncement}}
      content={
        <main
          id="main"
          tabIndex={-1}
          className="vf-shopping tw:mx-auto tw:flex tw:max-w-lg tw:flex-col tw:gap-6"
        >
          <h1>{signIn ? copy.signIn : copy.account}</h1>
          {signIn || session?.kind === 'customer' ? (
            <form method="post" onSubmit={submit} className="tw:flex tw:flex-col tw:gap-4">
              {signIn ? (
                <>
                  <Input
                    label={copy.email}
                    type="email"
                    name="email"
                    autoComplete="username"
                    required
                    maxLength={255}
                  />
                  <Input
                    label={copy.password}
                    type="password"
                    name="password"
                    autoComplete="current-password"
                    required
                    maxLength={1024}
                  />
                </>
              ) : (
                <p dir="ltr">{session.customer.email}</p>
              )}
              {failure && <p role="alert">{failure}</p>}
              <Button type="submit" disabled={busy}>
                {signIn ? copy.signIn : copy.signOut}
              </Button>
            </form>
          ) : session?.kind === 'unavailable' ? (
            <p role="alert">{copy.unavailable}</p>
          ) : (
            <Button href={shell.href.signin}>{copy.signIn}</Button>
          )}
          {orderHistory && session?.kind === 'customer' && (
            <LiveOrders key={session.customer.id} customerId={session.customer.id} />
          )}
        </main>
      }
      sticky={<></>}
    />
  );
}
