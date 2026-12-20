// Page behavior. Edit here, then run npm run build.
import React from 'react';
import {VF_NAV} from '../../../platform/browser/page-focus.js';
import {vfCopy} from './copy.js';
import {vfKeepPayment, vfSimulatedBank} from './payment-recovery.js';
import {vfAccountPhone, vfCustomerId} from '../../customer/account-data.js';
import {VF_EMPTY_PAYMENT_DRAFT} from '../../customer/customer-draft.js';
import {vfProductImage} from '../../catalog/catalog.js';
import {
  vfCardMessages,
  vfLineAvailable,
  vfLineQuantityValid,
  vfSampleBag
} from '../../cart/cart-lines.js';
import {paymentOptions, defaultPaymentMethod} from '../payment-options.js';
import {VF_DELIVERY} from '../../delivery/delivery-draft.js';
import {vfDeliveryDate} from '../../delivery/delivery-schedule.js';
import {vfDeliveryChanged} from '../../delivery/delivery-validation.js';
import {vfTotals} from '../../pricing/order-totals.js';
import {vfZone} from '../../delivery/delivery-zones.js';
import {VF_FA_DIGITS, vfSeparator} from '../../pricing/formatting.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {vfSummaryRows} from '../../pricing/promotions.js';
import {vfPageRoute, vfRouteUrl} from '../../shell/routing.js';
import {VF_STORE, vfPaymentMethods, vfLocalize} from '../../store/store-config.js';
import {vfDeliveryWhen} from '../../delivery/time.js';
import {vfOrderMessage} from '../order-message.js';
import {orderLineDisplay} from '../../orders/order-line-view.js';
import {
  vfBalanceDiscountOn,
  vfWalletBalance,
  vfWalletChange,
  vfWalletOf
} from '../../customer/wallet.js';
import {vfNow} from '../../../platform/browser/environment.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {useStorefrontApi, vfLiveStore} from '../../session/useStorefrontApi.js';
import {useStorefrontAnalytics} from '../../session/useStorefrontAnalytics.js';
import {checkoutOrderReady, orderParams, submitOrder} from './submit-order.js';
import {dismissCheckoutFailure} from './submission-state.js';
import {findCheckoutAttempt} from './checkout-attempt-storage.js';
import {useCheckoutPayment} from './useCheckoutPayment.js';

export function useCheckout(props) {
  const track = useStorefrontAnalytics();
  const getApi = useStorefrontApi();
  const [standaloneDraft, setStandaloneDraft] = React.useState(VF_EMPTY_PAYMENT_DRAFT);
  const draft = props.store?.paymentDraft ?? standaloneDraft;
  const updateDraft = update => {
    if (props.store?.setPaymentDraft) props.store.setPaymentDraft(update);
    else setStandaloneDraft(current => ({...current, ...update(current)}));
  };
  const [standaloneOrder, setStandaloneOrder] = React.useState(null);
  const [submission, setSubmission] = React.useState({
    err: false,
    busy: false,
    failed: false,
    unconfirmedAttempt: null,
    apiFailure: null,
    paymentSaveError: false,
    retryReview: false
  });
  const updateSubmission = update =>
    setSubmission(current => ({
      ...current,
      ...(typeof update === 'function' ? update(current) : update)
    }));
  const submissionLock = React.useRef(false);
  const vfAnnouncement = useStorefrontPage(props, 'checkout');
  const S = vfShellNavigation(props, 'checkout');
  const fa = S.fa;
  const L = S.lang;
  const m = S.m;
  const C = vfCopy(S);
  const st = props.store;
  const order = st ? st.order : standaloneOrder;
  const checkoutPending = !!st?.checkoutPending;
  const busy = submission.busy || checkoutPending;
  const liveApi = getApi();
  const backend = liveApi?.live ? liveApi.base : null;
  const tenant = props.tenant || 'default';
  const customerId = st?.customerId || vfCustomerId();
  React.useEffect(() => {
    // The session still owns the request across remounts. Restore only after it settles.
    if (checkoutPending) return;
    const restored = backend === null ? null : findCheckoutAttempt({tenant, backend, customerId});
    // oxlint-disable-next-line react/set-state-in-effect -- Restore a checkout attempt from browser storage for this tenant and customer.
    setSubmission(current => {
      if (restored?.key === current.unconfirmedAttempt?.key) return current;
      return {...current, unconfirmedAttempt: restored, failed: !!restored, apiFailure: null};
    });
  }, [tenant, backend, customerId, checkoutPending]);
  const attempt = submission.unconfirmedAttempt;
  const methodLocked = !!attempt;
  const canEditPayment = () => !checkoutPending && !submissionLock.current && !methodLocked;
  const displayedOrder = order || attempt?.record;
  const delivery = displayedOrder
    ? displayedOrder.delivery
    : (st?.delivery.draft ?? {...VF_DELIVERY, name: 'Mina', address: '12 Golha St, Azimiyeh'});
  const items = displayedOrder ? displayedOrder.lines : (st?.cart?.lines ?? vfSampleBag());
  // Signed-in customers can pay from their account balance when it covers the order; a large enough
  // balance takes the balance discount off the products (VF_STORE.wallet).
  const phone = vfAccountPhone(),
    balance = vfWalletBalance();
  const balanceTotals = vfTotals(items, delivery, balance);
  const canUseBalance = balance != null && balance >= balanceTotals.total;
  // The methods this store offers (VF_STORE.paymentMethods), each usable for this order or not.
  const live = vfLiveStore(getApi());
  const methods = vfPaymentMethods(live);
  const options = paymentOptions(methods, {
    zone: delivery.zone,
    balance,
    total: balanceTotals.total
  });
  const card = methods.find(method => method.id === 'card');
  const payment = card
    ? {
        ...card,
        holder: vfLocalize(card.holder, L, S.localeSettings),
        bank: vfLocalize(card.bank, L, S.localeSettings)
      }
    : null;
  const offers = id => options.some(option => option.id === id);
  // After a failed payment or order: the first usable method that isn't the one that failed.
  const otherThan = id => (options.find(option => option.available && option.id !== id) || {id}).id;
  const method = displayedOrder
    ? displayedOrder.method || 'card'
    : defaultPaymentMethod(options, draft.method);
  const P = C.migration;
  const PW = P.wallet;
  const apiFailure = submission.apiFailure;
  const recovery = apiFailure?.recovery;
  const reviewStep = recovery?.bag
    ? 'bag'
    : Object.keys(recovery?.delivery || {}).length
      ? 'delivery'
      : null;
  const review =
    reviewStep && props.go && st?.setCheckoutErrors
      ? {
          label: P.apiErrors[reviewStep],
          onClick: () => {
            st.setCheckoutErrors(recovery);
            props.go({view: 'bag', step: reviewStep});
            VF_NAV.focusById(reviewStep === 'bag' ? 'vf-checkout-bag-error' : 'vf-errors');
          }
        }
      : null;
  const codZones = (options.find(option => option.id === 'cod') || {}).zones || [];
  const totals = displayedOrder
    ? displayedOrder.totals
    : method === 'wallet'
      ? balanceTotals
      : vfTotals(items, delivery);
  const receiptChanged =
    !methodLocked &&
    method === 'card' &&
    !!(draft.last4 || draft.ref) &&
    draft.receiptAmount !== totals.total;
  const slotLabel = vfDeliveryWhen(
    {...delivery, date: delivery.date || vfDeliveryDate(delivery, vfNow(), items)},
    L
  );
  const fillWallet = (text, amount) =>
    text
      .replace('{balance}', m(amount))
      .replace('{percent}', S.n(VF_STORE.wallet.discountPercent))
      .replace('{left}', m(Math.max(0, balanceTotals.total - (balance || 0))));
  const walletNote =
    balance == null
      ? PW.signIn
      : !canUseBalance
        ? fillWallet(PW.short, balance)
        : fillWallet(vfBalanceDiscountOn(balance) ? PW.discount : PW.balance, balance);
  const done = !!order || props.step === 'done';
  // Below the discount line, say what topping up would save on this order: enough to reach the line
  // and to cover the discounted total.
  const rules = VF_STORE.wallet,
    discounted = vfTotals(items, delivery, rules.discountFrom);
  const discountGap =
    balance != null && !done && !vfBalanceDiscountOn(balance) && discounted.balanceDiscount
      ? Math.max(rules.discountFrom, discounted.total) - balance
      : 0;
  const discountHint = discountGap
    ? fillWallet(PW.hint, 0)
        .replace('{gap}', m(discountGap))
        .replace('{saving}', m(discounted.balanceDiscount))
    : '';
  // The checkout link without the bank's return parameters, so a reload doesn't verify again.
  const leavePaymentUrl = () => {
    if (vfPageRoute(props).paymentOrder)
      history.replaceState(history.state, '', vfRouteUrl({lang: L, view: 'checkout'}));
  };
  const completeOrder = record => {
    // Paying from the balance takes the total out of it now; a failed deduction stops the order.
    if (record.method === 'wallet') {
      const account = vfWalletChange(phone, -record.totals.total, {
        kind: 'order',
        order: record.id
      });
      if (!account) {
        updateSubmission({failed: true});
        return;
      }
      record = {...record, balanceAfter: vfWalletOf(account).balance};
    }
    if (st) {
      st.complete(record);
    } else setStandaloneOrder(record);
    // Every order counts as placed; only a payment already verified here (the bank confirmed it, or
    // the balance paid it) counts as a purchase. Card-to-card, pay on delivery and WhatsApp orders
    // wait for payment: the store reports their purchase once it confirms the money arrived. An
    // online order was reported as placed when checkout created it, before the bank trip.
    const params = orderParams(record);
    if (record.method === 'wallet')
      track?.event('order_placed', {...params, payment_status: 'paid'});
    else if (record.method !== 'online')
      track?.event('order_placed', {...params, payment_status: 'pending'});
    if (record.method === 'online' || record.method === 'wallet') track?.event('purchase', params);
  };
  // The bank confirmed an online payment: the order is placed, with the bank's tracking number. A
  // live store shows the one the API reported; the simulated bank makes one up.
  const {
    payment: bankPayment,
    setPayment: setBankPayment,
    verify,
    retryLive
  } = useCheckoutPayment(props, getApi, record => {
    vfKeepPayment(null, record.customerId);
    leavePaymentUrl();
    completeOrder({
      ...record,
      ref: record.ref || (vfLiveStore(getApi()) ? '' : String(vfNow().getTime()).slice(-12))
    });
  });
  return {
    ...S,
    vfAnnouncement,
    t: {
      ...S.t,
      ...C,
      payA: method === 'card' ? C.payA : P.methods[method] || C.pay,
      payB: method === 'card' ? C.payB : '',
      payP: method === 'card' ? C.payP : method ? P.descriptions[method] : '',
      place: method === 'card' ? C.place : P.actions[method],
      orderNo: order ? C.labels.order + '\u2068' + order.id + '\u2069' : C.orderNo
    },
    paying: !done && !bankPayment,
    // After an order, a guest can sign in with the mobile they gave to keep it with their account.
    offerAccount: done && !vfAccountPhone(),
    accountBody: C.accountBody.replace(
      '{phone}',
      '\u2068' +
        (fa ? VF_FA_DIGITS(delivery.senderPhone || '') : delivery.senderPhone || '') +
        '\u2069'
    ),
    isCard: method === 'card',
    isWhatsapp: method === 'whatsapp',
    isWallet: method === 'wallet',
    // None of the store's methods reaches this order (pay on delivery only, outside its zones).
    noMethod: !done && !method,
    walletAfter: fillWallet(PW.after, (balance || 0) - totals.total),
    // A signed-in customer whose balance is short can top up first; the bag waits here.
    showTopUp:
      offers('wallet') && !live && balance != null && (!canUseBalance || !!discountHint) && !done,
    discountHint: offers('wallet') ? discountHint : '',
    topUpLabel: PW.topUp,
    topUpHref: vfRouteUrl({lang: L, view: 'account', tab: 'balance', next: 'checkout'}),
    busy,
    placeDisabled: busy || submission.failed || done || !method,
    failed: submission.failed,
    apiFailure,
    apiFailureText: apiFailure && P.apiErrors[apiFailure.kind],
    review,
    receiptLocked: busy || methodLocked,
    // No answer came back (a timeout or a lost connection): the order may exist, so say so, and keep
    // the request unchanged so a retry reuses its idempotency key.
    unconfirmed: submission.failed && methodLocked,
    paymentNotice: P.demo,
    method,
    // With one method there is nothing to choose: its own heading and steps show.
    showMethods: options.length > 1,
    methodOptions: options.map(option => ({
      value: option.id,
      label: P.methods[option.id],
      description:
        option.reason === 'zone'
          ? P.codOff.replace(
              '{zones}',
              codZones.map(id => vfLocalize(vfZone(id), L, S.localeSettings)).join(fa ? '، ' : ', ')
            )
          : option.id === 'wallet'
            ? walletNote
            : undefined,
      disabled: busy || methodLocked || !option.available
    })),
    setMethod: value => {
      if (!canEditPayment()) return;
      updateDraft(() => ({method: value}));
      updateSubmission({
        paymentSaveError: false,
        retryReview: false,
        err: false,
        failed: false,
        apiFailure: null
      });
    },
    migration: P,
    waOrder: S.waWith(
      vfOrderMessage(items, delivery, totals.total, L, {localeSettings: S.localeSettings})
    ),
    openWhatsapp: event => {
      checkoutOrderReady(props, items, delivery, event);
    },
    retry: () => {
      updateSubmission(dismissCheckoutFailure);
      if (apiFailure?.recovery.payment && method === 'card') VF_NAV.focusById('vf-ref');
    },
    otherMethod: () => {
      if (!canEditPayment()) return;
      updateDraft(() => ({method: otherThan(method)}));
      updateSubmission({failed: false});
    },
    paymentStatus: P.statuses[method],
    done,
    fmt: fa ? v => VF_FA_DIGITS(v) : v => String(v),
    steps: [C.s1, C.s2, C.s3, C.s4].map(label => ({
      label
    })),
    // Earlier steps stay reachable: the bag, then delivery details.
    stepClick: i =>
      !done && props.go && i < 2 && props.go(i === 0 ? 'bag' : {view: 'bag', step: 'delivery'}),
    backHref: vfRouteUrl({lang: L, view: 'bag', step: 'delivery'}),
    goBack: e => {
      if (!props.go) return;
      e?.preventDefault?.();
      props.go({view: 'bag', step: 'delivery'});
    },
    totalLabel: m(totals.total),
    deliveryRows: [
      {
        label: C.to,
        value: delivery.name + vfSeparator(L) + '\u2068' + (delivery.phone || '') + '\u2069'
      },
      {
        label: C.address,
        value:
          vfLocalize(vfZone(delivery.zone), L, S.localeSettings) + vfSeparator(L) + delivery.address
      },
      {label: C.when, value: slotLabel}
    ],
    caption: C.caption,
    payLabels: C.payLabels,
    payment,
    copySheba: () => navigator.clipboard.writeText(payment?.sheba || ''),
    paymentSaveError: submission.paymentSaveError ? C.paymentSaveError : '',
    retryReview: submission.retryReview,
    reviewRetry: () => {
      const record = bankPayment?.record;
      const stockChanged =
        !record ||
        record.lines.some(
          line => !vfLineAvailable(line) || !vfLineQuantityValid(line, record.lines)
        );
      vfKeepPayment(null, record?.customerId);
      setBankPayment(null);
      updateSubmission({retryReview: false});
      props.go?.({view: 'bag', step: stockChanged ? 'bag' : 'delivery'});
    },
    receiptChanged,
    receiptChangeText: C.receiptChanged.replace('{amount}', m(totals.total)),
    confirmReceipt: () => canEditPayment() && updateDraft(() => ({receiptAmount: totals.total})),
    last4: attempt?.record.last4 ?? draft.last4,
    last4Err: submission.err ? C.last4Err : undefined,
    ref: attempt?.record.ref ?? draft.ref,
    refError: recovery?.payment,
    setRef: value => {
      if (!canEditPayment()) return;
      updateDraft(current => ({
        method,
        ref: value,
        receiptAmount: !current.last4 && !current.ref ? totals.total : current.receiptAmount
      }));
      updateSubmission({apiFailure: null, failed: false});
    },
    setLast4: value => {
      if (!canEditPayment()) return;
      updateDraft(current => ({
        method,
        last4: value
          .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
          .replace(/\D/g, '')
          .slice(0, 4),
        receiptAmount: !current.last4 && !current.ref ? totals.total : current.receiptAmount
      }));
      updateSubmission({err: false, apiFailure: null, failed: false});
    },
    submitOrder: () =>
      submitOrder(
        props,
        {
          items,
          delivery,
          totals,
          method,
          usable: options.some(option => option.id === method && option.available),
          receiptChanged,
          receipt: draft,
          done,
          failed: submission.failed,
          submissionLock,
          updateSubmission,
          paymentStatus: P.statuses[method],
          lang: props.lang ?? L,
          paymentInProgress: !!bankPayment,
          setPayment: setBankPayment,
          completeOrder
        },
        getApi(),
        track
      ),
    bankTrip: bankPayment && {
      status: bankPayment.status,
      amount: bankPayment.record
        ? m(bankPayment.record.totals.total)
        : bankPayment.amount != null
          ? m(bankPayment.amount)
          : undefined,
      orderNumber: bankPayment.record ? bankPayment.record.id : bankPayment.number || undefined,
      reference: bankPayment.reference,
      gateway: VF_STORE.gateway ? vfLocalize(VF_STORE.gateway, L, S.localeSettings) : undefined,
      // A live store sends the browser where the API says (docs/API.md, B3 and B30). The sample
      // store's simulated bank is this page: the return link carries its answer.
      redirect:
        bankPayment.status !== 'redirecting'
          ? undefined
          : live
            ? bankPayment.redirect || undefined
            : vfSimulatedBank(
                vfRouteUrl({
                  lang: L,
                  view: 'checkout',
                  paymentOrder: bankPayment.record.id,
                  paymentResult:
                    vfPageRoute(props).demo === 'error'
                      ? 'failed'
                      : bankPayment.record.attempt > 1
                        ? 'paid'
                        : VF_STORE.paymentDemo.online
                })
              ),
      supportHref: 'tel:' + VF_STORE.phone
    },
    payRetry: () => {
      const api = getApi();
      if (api?.live) {
        updateSubmission({retryReview: false});
        retryLive(bankPayment, api);
        return;
      }
      const previous = bankPayment?.record;
      if (
        !previous ||
        (previous.customerId && previous.customerId !== vfCustomerId()) ||
        vfDeliveryChanged(previous.delivery, new Date(), previous.lines) ||
        previous.lines.some(
          line => !vfLineAvailable(line) || !vfLineQuantityValid(line, previous.lines)
        )
      ) {
        updateSubmission({retryReview: true});
        VF_NAV.focusById('vf-payment-review');
        return;
      }
      updateSubmission({retryReview: false});
      const record = {...previous, attempt: (previous.attempt || 1) + 1};
      if (!vfKeepPayment(record)) {
        updateSubmission({paymentSaveError: true});
        return;
      }
      updateSubmission({paymentSaveError: false});
      leavePaymentUrl();
      setBankPayment({status: 'redirecting', record});
    },
    // A live order already exists on the server: another method would place a second one.
    payOther: live
      ? undefined
      : () => {
          vfKeepPayment(null);
          leavePaymentUrl();
          updateDraft(() => ({method: otherThan('online')}));
          setBankPayment(null);
          updateSubmission({
            retryReview: false,
            paymentSaveError: false
          });
        },
    // Asks again: the API in a live store; the simulated bank answers paid this time.
    payCheckAgain: () => {
      const number = bankPayment.record?.id || bankPayment.number;
      const api = getApi();
      if (api?.live) verify(number, undefined, api);
      else if (bankPayment.record) verify(number, 'paid');
      else leavePaymentUrl();
    },
    lines: items.map(line => {
      const {name, detail, quantity, amount} = orderLineDisplay(line, L, S.localeSettings);
      return {
        image: vfProductImage(line, L),
        name,
        meta: (detail ? detail + ' · ' : '') + '× ' + (fa ? VF_FA_DIGITS(quantity) : quantity),
        total: m(amount)
      };
    }),
    sums: vfSummaryRows(
      totals,
      delivery.promo,
      {...C, discount: S.t.discount, balanceDiscount: S.t.balanceDiscount},
      m,
      S.n
    ),
    doneRows: [
      {
        icon: 'calendar',
        label: C.when,
        value: slotLabel
      },
      {
        icon: 'map-pin',
        label: C.to,
        value:
          delivery.name +
          vfSeparator(L) +
          delivery.address +
          vfSeparator(L) +
          '\u2068' +
          delivery.phone +
          '\u2069'
      },
      {
        icon: 'user',
        label: C.labels.from,
        value: delivery.sender
          ? delivery.sender + vfSeparator(L) + '\u2068' + delivery.senderPhone + '\u2069'
          : ''
      },
      {
        icon: 'banknote',
        label: C.pay,
        value: P.methods[method] + vfSeparator(L) + m(totals.total)
      },
      {
        icon: 'banknote',
        label: PW.left,
        value:
          method === 'wallet' && order && order.balanceAfter != null ? m(order.balanceAfter) : ''
      },
      {
        icon: 'receipt',
        label: C.card,
        value:
          method === 'card'
            ? '•••• ' +
              (fa
                ? VF_FA_DIGITS(order ? order.last4 : draft.last4)
                : order
                  ? order.last4
                  : draft.last4)
            : ''
      },
      {
        icon: 'message-square',
        label: C.labels.cardMessage,
        value: vfCardMessages(items, delivery, L)
      },
      {
        icon: 'receipt',
        label: C.ref,
        value: order ? order.ref : draft.ref
      }
    ].filter(r => r.value)
  };
}
