'use client';

import React, {useContext} from 'react';
import {Alert} from '../../../design-system/components/Alert/Alert.jsx';
import {Button} from '../../../design-system/components/Button/Button.jsx';
import {Badge} from '../../../design-system/components/Badge/Badge.jsx';
import {StorefrontPageContext} from '../../session/page-context';
import {Shell} from '../../shell/components/Shell.jsx';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {StorefrontPageHeading} from '../../shell/components/StorefrontPageHeading/StorefrontPageHeading';
import {usePublicIdentity} from '../../customer/usePublicIdentity';
import {formatLaravelOrderMoney} from '../../pricing/laravel-order-money.js';
import {StorefrontOrderSummaryCard} from '../../pricing/components/StorefrontOrderSummaryCard/StorefrontOrderSummaryCard.jsx';
import {StorefrontTrackLayout} from '../tracking/components/StorefrontTrackLayout/StorefrontTrackLayout.jsx';
import {StorefrontTrackProgress} from '../tracking/components/StorefrontTrackProgress/StorefrontTrackProgress.jsx';
import {StorefrontTrackOrderDetails} from '../tracking/components/StorefrontTrackOrderDetails/StorefrontTrackOrderDetails.jsx';
import {StorefrontTrackOrderActions} from '../tracking/components/StorefrontTrackOrderActions/StorefrontTrackOrderActions.jsx';
import {orderResourceId} from '../order-contract';
import {liveOrderStatus} from '../order-status.js';
import {OrderReadFeedback} from './OrderReadFeedback.jsx';
import {liveOrdersCopy} from './live-copy.js';
import {orderDate, orderProgress, orderTone} from './order-presentation';
import {usePrivateOrders} from './usePrivateOrders';

export function LiveTracking({orderId}) {
  const props = useContext(StorefrontPageContext);
  const shell = vfShellNavigation(props, 'track');
  const vfAnnouncement = useStorefrontPage(props, 'track');
  const {identity, refresh} = usePublicIdentity();
  const text = liveOrdersCopy(shell.lang, shell.localeSettings);
  const customerId = identity.kind === 'customer' ? identity.customer.id : null;
  const requested = orderResourceId(orderId);
  let content;
  if (typeof customerId === 'number' && requested !== null)
    content = (
      <OwnedTracking
        key={customerId + ':' + requested}
        customerId={customerId}
        orderId={requested}
        shell={shell}
        text={text}
      />
    );
  else {
    const status =
      identity.kind === 'loading'
        ? 'loading'
        : identity.kind === 'guest'
          ? 'guest'
          : identity.kind === 'unavailable'
            ? 'error'
            : orderId === null
              ? 'choose'
              : 'missing';
    content = <TrackingFeedback shell={shell} text={text} kind={status} retry={refresh} />;
  }
  return <Shell v={{...shell, vfAnnouncement}} content={content} sticky={null} />;
}

function TrackingFeedback({shell, text, kind, retry}) {
  return (
    <StorefrontTrackLayout
      showOrder={false}
      heading={null}
      details={null}
      summary={null}
      feedback={null}
      lookup={
        <div className="tw:flex tw:flex-col tw:gap-4 tw:max-w-form">
          <StorefrontPageHeading title={text.tracking} />
          {kind === 'choose' ? (
            <p>{text.choose}</p>
          ) : (
            <OrderReadFeedback kind={kind} text={text} retry={retry} signIn={shell.href.signin} />
          )}
          {(kind === 'choose' || kind === 'missing') && (
            <Button href={shell.href.account} variant="secondary">
              {text.account}
            </Button>
          )}
        </div>
      }
    />
  );
}

function OwnedTracking({customerId, orderId, shell, text}) {
  const {lang, localeSettings, href, n} = shell;
  const {result, retry} = usePrivateOrders(customerId, lang, {kind: 'detail', orderId});
  if (result.kind !== 'ready')
    return <TrackingFeedback shell={shell} text={text} kind={result.kind} retry={retry} />;
  const order = result.data.order;
  const status = liveOrderStatus(order.status, lang, localeSettings);
  const progress = orderProgress(order.status, lang, localeSettings);
  const money = amount => formatLaravelOrderMoney(amount, order.currencyCode, lang, localeSettings);
  const placed = orderDate(order.placedAt, lang, localeSettings);
  const scheduled = orderDate(order.scheduledDeliveryDate, lang, localeSettings);
  return (
    <StorefrontTrackLayout
      showOrder={true}
      lookup={null}
      feedback={null}
      heading={
        <StorefrontPageHeading
          eyebrow={text.tracking}
          title={<bdi dir="ltr">{order.number}</bdi>}
          meta={<Badge tone={orderTone(order.status)}>{status}</Badge>}
        />
      }
      details={
        <>
          {progress ? (
            <StorefrontTrackProgress {...progress} label={text.progress} doneLabel={text.done} />
          ) : (
            <Alert tone={order.status === 'cancelled' ? 'warning' : 'neutral'} title={status} />
          )}
          <StorefrontTrackOrderDetails
            rows={[
              {label: text.status, value: status, icon: 'package-search'},
              placed && {
                label: text.placed,
                value: <time dateTime={order.placedAt}>{placed}</time>,
                icon: 'calendar'
              },
              scheduled && {
                label: text.scheduled,
                value: <time dateTime={order.scheduledDeliveryDate}>{scheduled}</time>,
                icon: 'truck'
              }
            ]}
          />
          <StorefrontTrackOrderActions
            contact={null}
            repeat={null}
            lookup={{href: href.account, label: text.account}}
          />
        </>
      }
      summary={
        <StorefrontOrderSummaryCard
          title={text.items}
          lines={order.lines.map(line => ({
            name: line.name || text.item,
            nameKind: 'title',
            meta: '× ' + n(line.quantity),
            total: money(line.lineAmount)
          }))}
          sums={[
            {label: text.subtotal, value: money(order.itemsAmount)},
            {label: text.delivery, value: money(order.deliveryAmount)},
            {label: text.total, value: money(order.totalAmount), strong: true}
          ]}
        />
      }
    />
  );
}
