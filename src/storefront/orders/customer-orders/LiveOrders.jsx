'use client';

import React, {useContext, useEffect, useRef, useState} from 'react';
import {Alert} from '../../../design-system/components/Alert/Alert.jsx';
import {Button} from '../../../design-system/components/Button/Button.jsx';
import {vfAssetBase} from '../../../platform/browser/environment.js';
import {StorefrontPageContext} from '../../session/page-context';
import {vfRoutePath} from '../../shell/routing.js';
import {vfLocale} from '../../store/store-config.js';
import {liveOrderStatus} from '../order-status.js';
import {liveOrdersCopy} from './live-copy.js';

function usePrivateOrders(url) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const content = useRef(null);

  useEffect(() => {
    if (!url) return;
    let request;
    let expiry;

    function clear() {
      request?.abort();
      clearTimeout(expiry);
      if (content.current) content.current.hidden = true;
      setResult(null);
    }

    async function load() {
      clear();
      if (document.visibilityState === 'hidden') return;
      const controller = new AbortController();
      request = controller;
      if (content.current) content.current.hidden = false;
      function publish(kind, data) {
        if (!controller.signal.aborted) setResult({url, kind, data});
      }

      try {
        const response = await fetch(url, {cache: 'no-store', signal: controller.signal});
        if (!response.ok) {
          publish(
            response.status === 401 ? 'guest' : response.status === 404 ? 'missing' : 'error'
          );
          return;
        }
        const data = await response.json();
        if (controller.signal.aborted) return;
        const remaining = Date.parse(data.expiresAt) - Date.now();
        if (!(remaining > 0)) {
          publish('guest');
          return;
        }
        publish('ready', data);
        expiry = setTimeout(() => publish('guest'), remaining);
      } catch {
        publish('error');
      }
    }

    function onPageShow(event) {
      if (event.persisted) load();
    }
    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') clear();
      else load();
    }

    load();
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', clear);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      request?.abort();
      clearTimeout(expiry);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', clear);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [url, attempt]);

  return {
    result: result?.url === url ? result : {kind: 'loading'},
    content,
    retry() {
      setResult(null);
      setAttempt(value => value + 1);
    }
  };
}

function printDate(value, locale) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat(locale.tag, {dateStyle: 'medium', timeZone: 'UTC'}).format(date);
}

function printAmount(amount, currency, locale, text) {
  if (currency === 'IRT')
    return new Intl.NumberFormat(locale.tag).format(amount) + ' ' + text.toman;
  const format = new Intl.NumberFormat(locale.tag, {style: 'currency', currency});
  return format.format(amount / 10 ** format.resolvedOptions().maximumFractionDigits);
}

function OrderFacts({order, lang, settings, text, details = false}) {
  const locale = vfLocale(lang, settings);
  const placed = printDate(order.placedAt, locale);
  const scheduled = printDate(order.scheduledDeliveryDate, locale);
  const money = amount => printAmount(amount, order.currencyCode, locale, text);
  return (
    <>
      {details && order.lines.length > 0 && (
        <ul aria-label={text.items} className="tw:flex tw:flex-col tw:gap-2">
          {order.lines.map(line => (
            <li key={line.id}>
              {line.name} × {new Intl.NumberFormat(locale.tag).format(line.quantity)}
              {' · '}
              {money(line.lineAmount)}
            </li>
          ))}
        </ul>
      )}
      <dl className="tw:grid tw:grid-cols-[1fr_auto] tw:gap-2">
        <dt>{text.status}</dt>
        <dd>{liveOrderStatus(order.status, lang, settings)}</dd>
        {placed && (
          <>
            <dt>{text.placed}</dt>
            <dd>
              <time dateTime={order.placedAt}>{placed}</time>
            </dd>
          </>
        )}
        {details && (
          <>
            {scheduled && (
              <>
                <dt>{text.scheduled}</dt>
                <dd>
                  <time dateTime={order.scheduledDeliveryDate}>{scheduled}</time>
                </dd>
              </>
            )}
            <dt>{text.subtotal}</dt>
            <dd>{money(order.itemsAmount)}</dd>
            <dt>{text.delivery}</dt>
            <dd>{money(order.deliveryAmount)}</dd>
          </>
        )}
        <dt>{text.total}</dt>
        <dd>{money(order.totalAmount)}</dd>
      </dl>
    </>
  );
}

export function LiveOrders({orderId = undefined, customerId = undefined}) {
  const {lang, localeSettings: settings} = useContext(StorefrontPageContext);
  const text = liveOrdersCopy(lang, settings);
  const [page, setPage] = useState(1);
  const detail = orderId !== undefined;
  const query = new URLSearchParams({locale: lang});
  if (detail) query.set('order', orderId ?? '');
  else query.set('page', String(page));
  if (customerId !== undefined) query.set('customer', String(customerId));
  const {result, content, retry} = usePrivateOrders(
    detail && orderId === null ? '' : vfAssetBase() + 'api/customer-orders/?' + query
  );
  const account = vfRoutePath({lang, view: 'account'});
  const signIn = vfRoutePath({lang, view: 'signin'});
  const track = vfRoutePath({lang, view: 'track'});
  const trackingHref = id => track + '?' + new URLSearchParams({order: String(id)});
  const Heading = detail ? 'h1' : 'h2';

  return (
    <section aria-labelledby="vf-live-orders-heading" className="tw:flex tw:flex-col tw:gap-4">
      <Heading id="vf-live-orders-heading">{detail ? text.tracking : text.history}</Heading>
      {detail && (
        <Button href={account} variant="secondary">
          {text.account}
        </Button>
      )}
      <div ref={content}>
        {detail && orderId === null ? (
          <p>{text.choose}</p>
        ) : result.kind === 'loading' ? (
          <p role="status">{text.loading}</p>
        ) : result.kind === 'guest' ? (
          <>
            <p>{text.guest}</p>
            <Button href={signIn}>{text.signIn}</Button>
          </>
        ) : result.kind === 'missing' ? (
          <Alert tone="neutral" title={text.missing} />
        ) : result.kind === 'error' ? (
          <Alert
            tone="danger"
            title={text.unavailable}
            action={
              <Button variant="secondary" onClick={retry}>
                {text.retry}
              </Button>
            }
          />
        ) : detail ? (
          <article className="tw:flex tw:flex-col tw:gap-4 tw:rounded-xl tw:border tw:p-4">
            <h2>
              <bdi>{result.data.order.number}</bdi>
            </h2>
            <OrderFacts
              order={result.data.order}
              lang={lang}
              settings={settings}
              text={text}
              details
            />
          </article>
        ) : (
          <>
            {result.data.orders.length === 0 && <p>{text.empty}</p>}
            {result.data.orders.length > 0 && (
              <ul className="tw:flex tw:flex-col tw:gap-4">
                {result.data.orders.map(order => (
                  <li
                    key={order.id}
                    className="tw:flex tw:flex-col tw:gap-3 tw:rounded-xl tw:border tw:p-4"
                  >
                    <h3>
                      <bdi>{order.number}</bdi>
                    </h3>
                    <OrderFacts order={order} lang={lang} settings={settings} text={text} />
                    <Button href={trackingHref(order.id)} variant="secondary">
                      {text.view} <bdi>{order.number}</bdi>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            {(page > 1 || result.data.hasNext) && (
              <nav aria-label={text.history} className="tw:mt-4 tw:flex tw:flex-wrap tw:gap-2">
                {page > 1 && <Button onClick={() => setPage(page - 1)}>{text.previous}</Button>}
                {result.data.hasNext && (
                  <Button onClick={() => setPage(page + 1)}>{text.next}</Button>
                )}
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
}
