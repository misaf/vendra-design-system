'use client';
import React, {useContext, useRef, useState} from 'react';
import {StorefrontPageContext} from '../../session/page-context';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {usePublicIdentity} from '../usePublicIdentity.ts';
import {customerSessionAction} from '../customer-session-client.ts';
import {useLiveWishlist} from '../saved/live-wishlist-context.ts';
import {usePublicSavedModel} from '../saved/usePublicSavedModel.ts';
import {liveWishlistCopy} from '../saved/live-copy.ts';
import {vfCopy as savedCopy} from '../saved/copy.js';
import {LiveOrders} from '../../orders/customer-orders/LiveOrders.jsx';
import {View} from './AccountView.jsx';

export default function PublicAccountScreen({copy, orderHistory}) {
  const props = useContext(StorefrontPageContext);
  const S = vfShellNavigation(props, 'account');
  const vfAnnouncement = useStorefrontPage(props, 'account');
  const {identity, refresh, endpoint} = usePublicIdentity();
  const wishlist = useLiveWishlist();
  const pendingRef = useRef(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState(null);
  const [selected, setSelected] = useState(null);
  const customerId = identity.kind === 'customer' ? identity.customer.id : undefined;
  /** @type {import('../customer-contract.ts').AccountCapability[]} */
  const capabilities = [];
  if (orderHistory) capabilities.push('orders');
  if (wishlist) capabilities.push('saved');
  const tabItems = capabilities.map(id => ({
    id,
    label: id === 'orders' ? copy.orders : copy.saved
  }));
  const asked = selected || props.routeInfo?.tab;
  const tab = capabilities.includes(asked) ? asked : capabilities[0];
  const savedText = savedCopy(S);
  const savedLabels = liveWishlistCopy(S.lang, S.localeSettings);
  const saved = usePublicSavedModel(
    wishlist,
    S.productLink,
    savedLabels.unavailable,
    typeof customerId === 'number' ? customerId : undefined,
    identity.kind === 'customer' && tab === 'saved'
  );
  /** @type {import('../customer-contract.ts').AccountAccessModel} */
  const access = {
    identity,
    capabilities,
    signIn: {label: copy.signIn, href: S.href.signin},
    retry: refresh,
    error: failure?.customerId === customerId ? failure?.message : undefined,
    signOut:
      typeof customerId === 'number'
        ? {
            label: copy.signOut,
            pending,
            onClick: async () => {
              if (pendingRef.current) return;
              pendingRef.current = true;
              setPending(true);
              setFailure(null);
              const result = await customerSessionAction(endpoint, 'DELETE', {customerId});
              if (result.kind === 'accepted') {
                location.replace(S.href.signin);
                return;
              }
              setFailure({
                customerId,
                message: result.kind === 'changed' ? copy.changed : copy.unavailable
              });
              if (result.kind === 'changed') refresh();
              pendingRef.current = false;
              setPending(false);
            }
          }
        : undefined
  };
  return (
    <View
      v={{
        ...S,
        vfAnnouncement,
        access,
        t: {
          ...S.t,
          ...savedText,
          ...copy,
          accA: copy.account,
          accB: undefined,
          savedEmptyA: savedText.emptyA,
          savedEmptyB: savedText.emptyB,
          savedEmptyP: savedText.emptyP
        },
        tabItems,
        tab,
        setTab: setSelected,
        isOrders: tab === 'orders',
        isSaved: tab === 'saved',
        saved,
        savedLabels
      }}
      orderHistory={
        typeof customerId === 'number' && orderHistory ? (
          <LiveOrders key={customerId} customerId={customerId} />
        ) : undefined
      }
    />
  );
}
