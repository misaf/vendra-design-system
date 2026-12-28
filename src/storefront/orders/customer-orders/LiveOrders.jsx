'use client';

import React, {useContext, useState} from 'react';
import {Button} from '../../../design-system/components/Button/Button.jsx';
import {StorefrontPageContext} from '../../session/page-context';
import {vfRoutePath} from '../../shell/routing.js';
import {StorefrontAccountOrders} from '../../customer/account/components/StorefrontAccountOrders/StorefrontAccountOrders.jsx';
import {OrderReadFeedback} from './OrderReadFeedback.jsx';
import {orderCard} from './order-presentation';
import {liveOrdersCopy} from './live-copy.js';
import {usePrivateOrders} from './usePrivateOrders';

export function LiveOrders({customerId}) {
  const {lang, localeSettings: settings} = useContext(StorefrontPageContext);
  const text = liveOrdersCopy(lang, settings);
  const [page, setPage] = useState(1);
  const {result, retry} = usePrivateOrders(customerId, lang, {kind: 'history', page});
  const signIn = vfRoutePath({lang, view: 'signin'});
  return (
    <section aria-labelledby="vf-live-orders-heading" className="tw:flex tw:flex-col tw:gap-4">
      <h2 id="vf-live-orders-heading">{text.history}</h2>
      {result.kind !== 'ready' ? (
        <OrderReadFeedback kind={result.kind} text={text} retry={retry} signIn={signIn} />
      ) : (
        <>
          {result.data.orders.length === 0 ? (
            <p>{text.empty}</p>
          ) : (
            <StorefrontAccountOrders
              orders={result.data.orders.map(order => orderCard(order, lang, settings, text.view))}
            />
          )}
          {(page > 1 || result.data.hasNext) && (
            <nav aria-label={text.history} className="tw:flex tw:flex-wrap tw:gap-2">
              {page > 1 && <Button onClick={() => setPage(page - 1)}>{text.previous}</Button>}
              {result.data.hasNext && (
                <Button onClick={() => setPage(page + 1)}>{text.next}</Button>
              )}
            </nav>
          )}
        </>
      )}
    </section>
  );
}
