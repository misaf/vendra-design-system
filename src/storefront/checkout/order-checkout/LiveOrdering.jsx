'use client';

import React, {useCallback, useContext, useEffect, useRef, useState} from 'react';
import {Alert} from '../../../design-system/components/Alert/Alert.jsx';
import {Button} from '../../../design-system/components/Button/Button.jsx';
import {Input} from '../../../design-system/components/Input/Input.jsx';
import {Shell} from '../../shell/components/Shell.jsx';
import {vfShellNavigation} from '../../shell/navigation.js';
import {StorefrontPageContext} from '../../session/page-context';
import {useRefreshLiveBagCount} from '../../cart/LiveBagCount';
import {LiveBagItems, LiveBagLines} from '../../cart/bag/LiveBagItems.jsx';
import {useLiveBag} from '../../cart/bag/useLiveBag';
import {formatLaravelOrderMoney} from '../../pricing/laravel-order-money.js';
import {vfLocalize} from '../../store/store-config.js';
import {DeliveryPin} from '../../delivery/ui/DeliveryPin.jsx';
import {orderingCopy} from './live-copy';
import {orderingRequest} from './ordering-client';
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

  return (
    <Shell
      v={shell}
      content={
        <main
          id="main"
          tabIndex={-1}
          className="vf-shopping vf-shopping--shop tw:mx-auto tw:flex tw:flex-col tw:gap-6"
        >
          <h1>{copy[view]}</h1>
          {active && (
            <OrderingBody
              key={shell.tenant + ':' + view + ':' + epoch}
              view={view}
              shell={shell}
              copy={copy}
            />
          )}
        </main>
      }
      sticky={<></>}
    />
  );
}

function OrderingBody({view, shell, copy}) {
  const {lang, localeSettings, href, tenant} = shell;
  const refreshBagCount = useRefreshLiveBagCount();
  const [pending, setPending] = useState(false);
  const writing = useRef(false);
  const [error, setError] = useState(null);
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
      const result = await response.json();
      if (result.customerId !== bag.customerId) throw new Error();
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

  if (snapshot.kind === 'loading') return <p role="status">{copy.loading}</p>;
  if (snapshot.kind === 'guest') return <Button href={href.signin}>{copy.signIn}</Button>;
  if (snapshot.kind === 'failed')
    return (
      <Alert
        tone="danger"
        title={copy.failed}
        action={<Button onClick={retryBag}>{copy.retry}</Button>}
      />
    );

  const problem = error && <Alert tone="danger" title={copy[error]} />;
  if (receipt) {
    return (
      <section aria-label={copy.receipt} role="status">
        <h2>{copy.receipt}</h2>
        <p>
          {copy.number} <bdi>{receipt.number}</bdi>
        </p>
        <p>{print(receipt.totalAmount, receipt.currencyCode)}</p>
        <p>{copy.paymentPending}</p>
        <Button href={href.shop}>{copy.shop}</Button>
      </section>
    );
  }
  if (view === 'checkout' && attempt) {
    return (
      <>
        {problem ?? <Alert tone="info" title={pending ? copy.loading : copy.pending} />}
        <Button onClick={place} disabled={pending || error === 'conflict'}>
          {copy.retry}
        </Button>
      </>
    );
  }
  if (bag.lines.length === 0) {
    return (
      <>
        {problem}
        <p>{copy.empty}</p>
        <Button href={href.shop}>{copy.shop}</Button>
      </>
    );
  }
  if (view === 'bag') {
    return (
      <>
        <LiveBagItems
          bag={bag}
          copy={copy}
          name={name}
          format={amount => print(amount, bag.currencyCode)}
          onUpdated={replaceBag}
          onGuest={markGuest}
        />
        <p>
          {copy.items} {print(bag.linesAmount, bag.currencyCode)}
        </p>
        {!bag.bankTransfer ? (
          <Alert tone="info" title={copy.gateway} />
        ) : (
          <Button href={href.checkout}>{copy.checkout}</Button>
        )}
      </>
    );
  }
  if (!bag.bankTransfer) return <Alert tone="info" title={copy.gateway} />;
  return (
    <>
      {problem}
      {review ? (
        <section className="tw:flex tw:flex-col tw:gap-3">
          <LiveBagLines
            lines={review.lines}
            copy={copy}
            name={name}
            format={amount => print(amount, review.currencyCode)}
          />
          <p>
            {copy.items} {print(review.linesAmount, review.currencyCode)}
          </p>
          <p>
            {copy.deliveryFee} {print(review.deliveryAmount, review.currencyCode)}
          </p>
          <p>
            {copy.total} {print(review.totalAmount, review.currencyCode)}
          </p>
          <p>{name(review.paymentName) || copy.payment}</p>
          <Button variant="secondary" onClick={() => setReview(null)}>
            {copy.edit}
          </Button>
          <Button onClick={place} disabled={pending}>
            {copy.place}
          </Button>
        </section>
      ) : (
        <DeliveryForm copy={copy} pending={pending} onReview={reviewDelivery} />
      )}
      <Button variant="secondary" href={href.bag}>
        {copy.viewBag}
      </Button>
    </>
  );
}

function DeliveryForm({copy, pending, onReview}) {
  const [location, setLocation] = useState(null);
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
        label={copy.recipient}
        autoComplete="section-delivery shipping name"
        maxLength={255}
        required
      />
      <DeliveryPin copy={copy} location={location} onChange={setLocation} />
      <Input name="paymentReference" label={copy.reference} maxLength={255} />
      <Button type="submit" disabled={pending || !location}>
        {copy.reviewButton}
      </Button>
    </form>
  );
}
