'use client';

import React, {useContext} from 'react';
import {StorefrontPageContext} from '../../session/page-context';
import {Shell} from '../../shell/components/Shell.jsx';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {LiveOrders} from './LiveOrders.jsx';

export function LiveTracking({orderId}) {
  const props = useContext(StorefrontPageContext);
  const shell = vfShellNavigation(props, 'track');
  const vfAnnouncement = useStorefrontPage(props, 'track');
  return (
    <Shell
      v={{...shell, vfAnnouncement}}
      content={
        <main id="main" tabIndex={-1} className="vf-shopping tw:mx-auto tw:max-w-2xl">
          <LiveOrders orderId={orderId} />
        </main>
      }
      sticky={null}
    />
  );
}
