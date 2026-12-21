'use client';

import React, {useContext, useEffect, useRef, useState} from 'react';
import {Alert} from '../../../design-system/components/Alert/Alert.jsx';
import {Button} from '../../../design-system/components/Button/Button.jsx';
import {Input} from '../../../design-system/components/Input/Input.jsx';
import {LocationPicker} from '../../../design-system/components/LocationPicker/LocationPicker.jsx';
import {validLocation} from '../../../design-system/utils/coordinates.js';
import {vfLoadLeaflet} from '../../../platform/browser/integrations/leaflet.js';
import {vfAssetBase} from '../../../platform/browser/environment.js';
import {Shell} from '../../shell/components/Shell.jsx';
import {vfShellNavigation} from '../../shell/navigation.js';
import {StorefrontPageContext} from '../../session/page-context';
import {useRefreshLiveBagCount} from '../../cart/LiveBagCount';
import {VF_STORE, vfLocalize, vfLocale} from '../../store/store-config.js';
import {vfLatin} from '../../pricing/formatting.js';
import {checkoutAttempt} from './checkout-attempt.js';
import {
  clearCheckoutAttempt,
  findCheckoutAttempt,
  keepCheckoutAttempt,
  keepCheckoutReceipt
} from './checkout-attempt-storage.js';
import {orderingCopy} from './live-copy';
import {isReceipt, orderingRequest} from './ordering-client';

function money(amount, currency, lang, settings) {
  const {tag, digits} = vfLocale(lang, settings);
  if (currency === 'IRT')
    return (
      new Intl.NumberFormat(tag, {numberingSystem: digits}).format(amount) +
      ' ' +
      vfLocalize({en: 'Toman', fa: 'تومان', ar: 'تومان'}, lang, settings)
    );
  const format = new Intl.NumberFormat(tag, {style: 'currency', currency, numberingSystem: digits});
  return format.format(amount / 10 ** format.resolvedOptions().maximumFractionDigits);
}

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
            <OrderingBody key={view + ':' + epoch} view={view} shell={shell} copy={copy} />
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
  const [snapshot, setSnapshot] = useState(null);
  const [reload, setReload] = useState(0);
  const [pending, setPending] = useState(false);
  const writing = useRef(false);
  const [error, setError] = useState(null);
  const [review, setReview] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const bag = snapshot?.kind === 'ready' ? snapshot.bag : null;
  const scope = bag && {tenant, backend: vfAssetBase() + 'ordering', customerId: bag.customerId};
  const print = (value, currency) => money(value, currency, lang, localeSettings);
  const name = values => vfLocalize(values, lang, localeSettings);
  const expiresAt = bag?.expiresAt;
  const customerId = bag?.customerId;
  const receipt = confirmation?.order;

  useEffect(() => {
    const controller = new AbortController();
    orderingRequest('bag', 'GET', undefined, undefined, controller.signal)
      .then(async response => {
        if (controller.signal.aborted) return;
        if (!response.ok) {
          setSnapshot({kind: response.status === 401 ? 'guest' : 'failed'});
          if (response.status === 401) void refreshBagCount?.();
          return;
        }
        const current = await response.json();
        if (controller.signal.aborted) return;
        setSnapshot({kind: 'ready', bag: current});
        if (view === 'checkout') {
          const saved = findCheckoutAttempt({
            tenant,
            backend: vfAssetBase() + 'ordering',
            customerId: current.customerId
          });
          if (isReceipt(saved?.record.receipt)) {
            setConfirmation({key: saved.key, order: saved.record.receipt});
          } else {
            setAttempt(saved);
          }
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setSnapshot({kind: 'failed'});
      });
    return () => controller.abort();
  }, [refreshBagCount, reload, tenant, view]);

  useEffect(() => {
    if (!expiresAt) return;
    const timer = setTimeout(
      () => {
        setSnapshot({kind: 'guest'});
        setReview(null);
        setConfirmation(null);
      },
      Math.max(0, Date.parse(expiresAt) - Date.now())
    );
    return () => clearTimeout(timer);
  }, [expiresAt]);

  useEffect(() => {
    // Keep recovery available until the authenticated checkout renders the receipt.
    if (!confirmation || customerId === undefined || document.visibilityState === 'hidden') return;
    clearCheckoutAttempt(
      {tenant, backend: vfAssetBase() + 'ordering', customerId},
      confirmation.key
    );
  }, [confirmation, customerId, tenant]);

  function retryBag() {
    setSnapshot(null);
    setReload(value => value + 1);
  }

  async function send(action, method, data, key) {
    if (writing.current) return;
    writing.current = true;
    setPending(true);
    setError(null);
    try {
      const response = await orderingRequest(
        action,
        method,
        {...data, customerId: bag.customerId},
        key
      );
      if (response.status === 401) {
        setSnapshot({kind: 'guest'});
        setReview(null);
        if (action === 'review') void refreshBagCount?.();
        return;
      }
      if (!response.ok) {
        const problem = response.status === 422 ? (await response.json()).code : null;
        if (action === 'place') {
          // A definitive refusal is returned only after Laravel checks for a committed replay.
          if (['bag', 'delivery', 'gateway', 'review'].includes(problem)) {
            clearCheckoutAttempt(scope, key);
            setAttempt(null);
            setReview(null);
            retryBag();
          } else {
            setError(response.status === 409 ? 'conflict' : 'pending');
            return;
          }
        }
        setError(problem === 'bag' ? 'bagChanged' : copy[problem] ? problem : 'failed');
        return;
      }
      const result = await response.json();
      if (result.customerId !== bag.customerId) throw new Error();
      if (action === 'bag') setSnapshot({kind: 'ready', bag: result});
      if (action === 'review') setReview(result);
      if (action === 'place') {
        if (response.status !== 201 || !isReceipt(result.order)) throw new Error();
        keepCheckoutReceipt(scope, key, result.order);
        setAttempt(null);
        setConfirmation({key, order: result.order});
      }
    } catch {
      setError(action === 'place' ? 'pending' : 'failed');
    } finally {
      writing.current = false;
      setPending(false);
      if (action !== 'review') void refreshBagCount?.();
    }
  }

  function place() {
    if (writing.current) return;
    const current =
      attempt ?? checkoutAttempt({customerId: bag.customerId}, {review: review.review}, review.key);
    if (!keepCheckoutAttempt(scope, current)) {
      setError('failed');
      return;
    }
    setAttempt(current);
    void send('place', 'POST', current.request, current.key);
  }

  if (!snapshot) return <p role="status">{copy.loading}</p>;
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
        {problem}
        <Lines
          lines={bag.lines}
          copy={copy}
          name={name}
          format={amount => print(amount, bag.currencyCode)}
          change={(productId, quantity) => send('bag', 'PUT', {productId, quantity})}
          pending={pending}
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
          <Lines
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
        <DeliveryForm
          copy={copy}
          pending={pending}
          onReview={data => send('review', 'POST', data)}
        />
      )}
      <Button variant="secondary" href={href.bag}>
        {copy.viewBag}
      </Button>
    </>
  );
}

function Lines({lines, copy, format, name, change = undefined, pending = false}) {
  return (
    <ul className="tw:flex tw:flex-col tw:gap-4">
      {lines.map(line => (
        <li key={line.productId} className="tw:flex tw:flex-col tw:gap-2">
          <strong>{name(line.name) || copy.unavailable}</strong>
          <span>
            {line.unitAmount === null ? copy.unavailable : format(line.unitAmount)} ×{' '}
            {line.quantity}
          </span>
          {change && (
            <form
              key={line.quantity}
              className="tw:flex tw:flex-wrap tw:items-end tw:gap-2"
              onSubmit={event => {
                event.preventDefault();
                change(line.productId, Number(new FormData(event.currentTarget).get('quantity')));
              }}
            >
              <Input
                label={copy.quantity}
                name="quantity"
                type="number"
                min={1}
                max={99}
                defaultValue={String(line.quantity)}
                required
              />
              <Button type="submit" variant="secondary" disabled={pending}>
                {copy.update}
              </Button>
              <Button
                variant="secondary"
                onClick={() => change(line.productId, 0)}
                disabled={pending}
              >
                {copy.remove}
              </Button>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}

function DeliveryForm({copy, pending, onReview}) {
  const [point, setPoint] = useState({lat: '', lng: ''});
  const latitude = Number(vfLatin(point.lat).replace('٫', '.'));
  const longitude = Number(vfLatin(point.lng).replace('٫', '.'));
  const location =
    point.lat.trim() && point.lng.trim() && validLocation({lat: latitude, lng: longitude})
      ? {lat: latitude, lng: longitude}
      : null;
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
      <LocationPicker
        id="delivery-pin"
        label={copy.pin}
        status={copy.map}
        value={location}
        onChange={next => setPoint({lat: String(next.lat), lng: String(next.lng)})}
        loadLeaflet={/** @type {any} */ (vfLoadLeaflet)}
        center={[VF_STORE.map.center[0], VF_STORE.map.center[1]]}
        tiles={{url: VF_STORE.map.tiles, attribution: VF_STORE.map.attribution}}
        locateLabel={copy.locate}
      />
      <div className="tw:flex tw:flex-wrap tw:gap-2">
        <Input
          dir="ltr"
          label={copy.lat}
          inputMode="decimal"
          value={point.lat}
          onChange={lat => setPoint({...point, lat})}
          required
        />
        <Input
          dir="ltr"
          label={copy.lng}
          inputMode="decimal"
          value={point.lng}
          onChange={lng => setPoint({...point, lng})}
          required
        />
      </div>
      <Input name="paymentReference" label={copy.reference} maxLength={255} />
      <Button type="submit" disabled={pending || !location}>
        {copy.reviewButton}
      </Button>
    </form>
  );
}
