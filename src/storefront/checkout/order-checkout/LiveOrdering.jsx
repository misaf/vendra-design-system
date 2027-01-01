'use client';

import React, {useCallback, useContext, useEffect, useRef, useState} from 'react';
import {Alert} from '../../../design-system/components/Alert/Alert.tsx';
import {Button} from '../../../design-system/components/Button/Button.tsx';
import {Input} from '../../../design-system/components/Input/Input.tsx';
import {Shell} from '../../shell/components/Shell.jsx';
import {vfShellNavigation} from '../../shell/navigation.js';
import {StorefrontPageContext} from '../../session/page-context';
import {useRefreshLiveBagCount} from '../../cart/LiveBagCount';
import {LiveBagItems} from '../../cart/bag/LiveBagItems.jsx';
import {useLiveBag} from '../../cart/bag/useLiveBag';
import {formatLaravelOrderMoney} from '../../pricing/laravel-order-money.js';
import {vfLocalize} from '../../store/store-config.js';
import {DeliveryPin} from '../../delivery/ui/DeliveryPin.jsx';
import {Card} from '../../../design-system/components/Card/Card.tsx';
import {StorefrontOrderSummaryCard} from '../../pricing/components/StorefrontOrderSummaryCard/StorefrontOrderSummaryCard.jsx';
import {StorefrontPageHeading} from '../../shell/components/StorefrontPageHeading/StorefrontPageHeading';
import {StorefrontBagFeedback} from '../../cart/bag/components/StorefrontBagFeedback/StorefrontBagFeedback.jsx';
import {StorefrontBagLayout} from '../../cart/bag/components/StorefrontBagLayout/StorefrontBagLayout.jsx';
import {StorefrontBagSummary} from '../../cart/bag/components/StorefrontBagSummary/StorefrontBagSummary.jsx';
import {StorefrontBagSticky} from '../../cart/bag/components/StorefrontBagSticky/StorefrontBagSticky.jsx';
import {StorefrontCheckoutConfirmation} from './components/StorefrontCheckoutConfirmation/StorefrontCheckoutConfirmation.jsx';
import {ownedOrderHref} from '../../orders/customer-orders/order-presentation';
import {StorefrontCheckoutLayout} from './components/StorefrontCheckoutLayout/StorefrontCheckoutLayout.jsx';
import {StorefrontCheckoutDeliveryReview} from './components/StorefrontCheckoutDeliveryReview/StorefrontCheckoutDeliveryReview.jsx';
import {StorefrontCheckoutSticky} from './components/StorefrontCheckoutSticky/StorefrontCheckoutSticky.jsx';
import {StorefrontCheckoutSubmission} from './components/StorefrontCheckoutSubmission/StorefrontCheckoutSubmission.jsx';
import {vfLocationText} from '../../delivery/location.js';
import {orderingCopy} from './live-copy';
import {decodeReview, orderingRequest} from './ordering-client';
import {
  acknowledgeOrder,
  liveCheckoutScope,
  placeOrder,
  prepareOrder,
  restoreOrder
} from './place-order';

export function LiveOrdering({view}) {
  const props = useContext(StorefrontPageContext);
  const shell = vfShellNavigation(props, view);
  const copy = orderingCopy(props.lang);
  const [epoch, setEpoch] = useState(0);
  const [active, setActive] = useState(true);

  useEffect(() => {
    function refresh() {
      const visible = document.visibilityState !== 'hidden';
      setActive(visible);
      if (visible) setEpoch(value => value + 1);
    }
    function hide() {
      setActive(false);
    }
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', refresh);
    };
  }, []);

  return active ? (
    <OrderingBody
      key={shell.tenant + ':' + view + ':' + epoch}
      view={view}
      shell={shell}
      copy={copy}
    />
  ) : (
    <Shell v={shell} content={<main id="main" tabIndex={-1} />} sticky={null} />
  );
}

function OrderingBody({view, shell, copy}) {
  const {lang, localeSettings, href, tenant} = shell;
  const refreshBagCount = useRefreshLiveBagCount();
  const [pending, setPending] = useState(false);
  const writing = useRef(false);
  const [error, setError] = useState(null);
  const [delivery, setDelivery] = useState(null);
  const [review, setReview] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const restoreCheckout = useCallback(
    bag => {
      const saved = restoreOrder(liveCheckoutScope(tenant, bag.customerId));
      setConfirmation(saved?.kind === 'confirmed' ? saved.confirmation : null);
      setAttempt(saved?.kind === 'pending' ? saved.attempt : null);
    },
    [tenant]
  );
  const clearCheckout = useCallback(() => {
    setReview(null);
    setDelivery(null);
    setConfirmation(null);
    setAttempt(null);
  }, []);
  const {snapshot, retryBag, replaceBag, markGuest} = useLiveBag(
    view === 'checkout' ? {onLoaded: restoreCheckout, onExpired: clearCheckout} : undefined
  );
  const bag = snapshot.kind === 'ready' ? snapshot.bag : null;
  const scope = bag && liveCheckoutScope(tenant, bag.customerId);
  const print = (value, currency) => formatLaravelOrderMoney(value, currency, lang, localeSettings);
  const name = values => vfLocalize(values, lang, localeSettings);
  const customerId = bag?.customerId;
  const receipt = confirmation?.order;

  useEffect(() => {
    // Keep recovery available until the authenticated checkout renders the receipt.
    if (!confirmation || customerId === undefined || document.visibilityState === 'hidden') return;
    acknowledgeOrder(liveCheckoutScope(tenant, customerId), confirmation.key);
  }, [confirmation, customerId, tenant]);

  useEffect(() => {
    if (review || attempt || confirmation) document.getElementById('main')?.focus();
  }, [review, attempt, confirmation]);

  async function reviewDelivery(data) {
    if (writing.current) return;
    writing.current = true;
    setPending(true);
    setError(null);
    try {
      const response = await orderingRequest('review', {
        ...data,
        customerId: bag.customerId
      });
      if (response.status === 401) {
        markGuest();
        clearCheckout();
        void refreshBagCount?.();
        return;
      }
      if (!response.ok) {
        const problem = response.status === 422 ? (await response.json()).code : null;
        setError(problem === 'bag' ? 'bagChanged' : copy[problem] ? problem : 'failed');
        return;
      }
      const result = decodeReview(await response.json(), bag.customerId);
      if (!result) throw new Error();
      setDelivery(data);
      setReview(result);
    } catch {
      setError('failed');
    } finally {
      writing.current = false;
      setPending(false);
    }
  }

  async function place() {
    if (writing.current) return;
    const current = attempt ?? prepareOrder(scope, review);
    if (!current) {
      setError('failed');
      return;
    }

    writing.current = true;
    setPending(true);
    setError(null);
    setAttempt(current);
    try {
      const result = await placeOrder(scope, current);
      switch (result.kind) {
        case 'guest':
          markGuest();
          clearCheckout();
          break;
        case 'confirmed':
          setAttempt(null);
          setConfirmation(result.confirmation);
          break;
        case 'refused':
          setAttempt(null);
          setReview(null);
          setError(result.code === 'bag' ? 'bagChanged' : result.code);
          retryBag();
          break;
        default:
          setError(result.kind);
      }
    } finally {
      writing.current = false;
      setPending(false);
      void refreshBagCount?.();
    }
  }

  const heading = <StorefrontPageHeading title={copy[view]} />;
  const wrap = (content, sticky = null) => (
    <Shell
      v={shell}
      content={content}
      sticky={sticky}
      enclosedCheckout={
        view === 'checkout'
          ? {
              back: {href: href.bag, label: copy.viewBag},
              confirmLeave: false
            }
          : undefined
      }
    />
  );
  const simple = content =>
    wrap(
      <main id="main" tabIndex={-1} className="vf-form vf-form--bag tw:mx-auto">
        {heading}
        {content}
      </main>
    );
  if (snapshot.kind === 'loading') return simple(<p role="status">{copy.loading}</p>);
  if (snapshot.kind === 'guest') return simple(<Button href={href.signin}>{copy.signIn}</Button>);
  if (snapshot.kind === 'failed')
    return simple(
      <Alert
        tone="danger"
        title={copy.failed}
        action={<Button onClick={retryBag}>{copy.retry}</Button>}
      />
    );

  const problem = error && <Alert tone="danger" title={copy[error]} />;
  if (receipt)
    return wrap(
      <StorefrontCheckoutLayout
        showPayment={false}
        notices={null}
        progress={null}
        heading={null}
        review={null}
        payment={null}
        summary={null}
        bank={null}
        success={
          <StorefrontCheckoutConfirmation
            progress={null}
            heading={{title: copy.receipt, body: copy.paymentPending}}
            status={copy.paymentPendingLabel}
            rows={[
              {label: copy.number, value: <bdi dir="ltr">{receipt.number}</bdi>, icon: 'receipt'},
              {
                label: copy.total,
                value: print(receipt.totalAmount, receipt.currencyCode),
                icon: 'banknote'
              }
            ]}
            account={{visible: false}}
            links={{
              track: href.track
                ? {href: ownedOrderHref(lang, receipt.id), label: copy.track}
                : null,
              shop: {href: href.shop, label: copy.shop}
            }}
          />
        }
      />
    );
  if (view === 'checkout' && attempt)
    return simple(
      <>
        {problem ?? <Alert tone="info" title={pending ? copy.loading : copy.pending} />}
        <Button onClick={place} disabled={pending || error === 'conflict'}>
          {copy.retry}
        </Button>
      </>
    );
  if (bag.lines.length === 0)
    return wrap(
      <StorefrontBagLayout
        showContents={false}
        editingItems={false}
        notice={problem}
        heading={null}
        progress={null}
        items={null}
        summary={null}
        empty={
          <StorefrontBagFeedback
            variant="empty"
            labels={{title: copy.empty, action: copy.shop}}
            href={href.shop}
          />
        }
      />
    );

  const formatQuantity = value =>
    new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US').format(value);
  const summaryLines = quote =>
    quote.lines.map(line => ({
      name: name(line.name) || copy.unavailable,
      nameKind: 'title',
      meta: copy.quantity + ' ' + formatQuantity(line.quantity),
      total:
        line.unitAmount === null
          ? undefined
          : print(line.unitAmount * line.quantity, quote.currencyCode)
    }));
  const items = print(bag.linesAmount, bag.currencyCode);
  const canCheckout = bag.bankTransfer && bag.lines.every(line => line.unitAmount !== null);
  const checkoutAction = {visible: canCheckout, label: copy.checkout, href: href.checkout};
  const hidden = {visible: false};
  if (view === 'bag')
    return wrap(
      <StorefrontBagLayout
        showContents={true}
        editingItems={true}
        notice={problem}
        progress={null}
        heading={heading}
        items={
          <LiveBagItems
            bag={bag}
            copy={copy}
            name={name}
            formatQuantity={formatQuantity}
            format={amount => print(amount, bag.currencyCode)}
            onUpdated={replaceBag}
            onGuest={markGuest}
          />
        }
        summary={
          <>
            {!bag.bankTransfer && <Alert tone="info" title={copy.gateway} />}
            {bag.bankTransfer && !canCheckout && <Alert tone="warning" title={copy.bagChanged} />}
            <StorefrontBagSummary
              summary={{
                title: copy.summary,
                lines: summaryLines(bag),
                sums: [{label: copy.items, value: items, strong: true}],
                itemsDisclosureLabel: undefined
              }}
              freeDelivery={null}
              promo={hidden}
              actions={{delivery: checkoutAction, payment: hidden, back: hidden}}
              paymentNote={copy.deliveryPending}
            />
          </>
        }
        empty={null}
      />,
      canCheckout ? (
        <StorefrontBagSticky
          summary={{label: copy.items, total: items}}
          delivery={checkoutAction}
          payment={hidden}
        />
      ) : null
    );
  if (!canCheckout)
    return simple(
      <>
        <Alert tone="info" title={bag.bankTransfer ? copy.bagChanged : copy.gateway} />
        <Button href={href.bag}>{copy.viewBag}</Button>
      </>
    );
  const quote = review ?? bag;
  const sums = [
    {label: copy.items, value: print(quote.linesAmount, quote.currencyCode), strong: !review}
  ];
  if (review)
    sums.push(
      {
        label: copy.deliveryFee,
        value: print(review.deliveryAmount, review.currencyCode),
        strong: false
      },
      {label: copy.total, value: print(review.totalAmount, review.currencyCode), strong: true}
    );
  const placeAction = {label: copy.place, disabled: pending, loading: pending, onClick: place};
  return wrap(
    <StorefrontCheckoutLayout
      showPayment={true}
      notices={problem}
      progress={null}
      heading={heading}
      review={
        review ? (
          <StorefrontCheckoutDeliveryReview
            labels={{title: copy.deliveryDetails, edit: copy.edit}}
            edit={{
              onClick: () => {
                if (!writing.current) setReview(null);
              },
              href: undefined
            }}
            rows={[
              {label: copy.recipient, value: delivery.recipientName, icon: 'user'},
              {
                label: copy.pin,
                value: vfLocationText(
                  {lat: delivery.latitude, lng: delivery.longitude},
                  lang === 'fa'
                ),
                icon: 'map-pin'
              }
            ]}
          />
        ) : (
          <Card padding={20}>
            <DeliveryForm
              copy={copy}
              pending={pending}
              onReview={reviewDelivery}
              initial={delivery}
            />
          </Card>
        )
      }
      payment={
        review ? (
          <Card padding={20}>
            <h2>{name(review.paymentName) || copy.payment}</h2>
            <StorefrontCheckoutSubmission
              whatsapp={hidden}
              processing={copy.loading}
              failure={hidden}
              safe={copy.paymentNote}
              place={placeAction}
              back={{href: href.bag, label: copy.viewBag}}
            />
          </Card>
        ) : (
          <Button variant="secondary" href={href.bag}>
            {copy.viewBag}
          </Button>
        )
      }
      summary={
        <>
          <StorefrontOrderSummaryCard
            title={copy.summary}
            lines={summaryLines(quote)}
            sums={sums}
          />
          {!review && <p>{copy.deliveryPending}</p>}
        </>
      }
      bank={null}
      success={null}
    />,
    review ? (
      <StorefrontCheckoutSticky
        summary={{label: copy.total, value: print(review.totalAmount, review.currencyCode)}}
        place={placeAction}
      />
    ) : null
  );
}

function DeliveryForm({copy, pending, onReview, initial}) {
  const [location, setLocation] = useState(
    initial ? {lat: initial.latitude, lng: initial.longitude} : null
  );
  return (
    <form
      className="tw:flex tw:flex-col tw:gap-3"
      onSubmit={event => {
        event.preventDefault();
        if (!location) return;
        const fields = new FormData(event.currentTarget);
        onReview({
          recipientName: fields.get('recipientName'),
          paymentReference: fields.get('paymentReference') || null,
          latitude: location.lat,
          longitude: location.lng
        });
      }}
    >
      <Input
        name="recipientName"
        defaultValue={initial?.recipientName}
        label={copy.recipient}
        autoComplete="section-delivery shipping name"
        maxLength={255}
        required
      />
      <DeliveryPin copy={copy} location={location} onChange={setLocation} />
      <Input
        name="paymentReference"
        defaultValue={initial?.paymentReference ?? ''}
        label={copy.reference}
        maxLength={255}
      />
      <Button type="submit" disabled={pending || !location}>
        {copy.reviewButton}
      </Button>
    </form>
  );
}
