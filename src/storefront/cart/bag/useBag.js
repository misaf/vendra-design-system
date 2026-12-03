// Page behavior. Edit here, then run npm run build.
import React from 'react';
import {vfCopy} from './copy.js';
import {vfOrderMessage} from '../../checkout/order-message.js';
import {vfAccountLoad, vfAccountPhone} from '../../customer/account-data.js';
import {VF_ADDONS, vfProductImage} from '../../catalog/catalog.js';
import {
  vfCardMessages,
  vfLineHasCard,
  vfLineItems,
  vfLineToken,
  vfAddCard,
  vfUndoCardAddition,
  vfSampleBag
} from '../cart-lines.js';
import {vfTokenText} from '../../catalog/catalog.js';
import {
  vfLineAvailable,
  vfLineQuantityMax,
  vfLineQuantityValid,
  vfMergePriceChanges,
  vfRepriceLines,
  vfRestoreBagLine,
  vfSetBagLineQuantity
} from '../cart-lines.js';
import {VF_DELIVERY} from '../../delivery/delivery-draft.js';
import {
  VF_FREE_DELIVERY_THRESHOLD,
  VF_FREE_DELIVERY_ZONES,
  vfFreeDelivery,
  vfTotals,
  VF_PROMOS
} from '../../pricing/order-totals.js';
import {VF_ZONES, vfZone, vfZoneAt} from '../../delivery/delivery-zones.js';
import {vfDeliveryCutoff, vfDeliveryHint} from '../../delivery/delivery-copy.js';
import {
  vfBagSameDay,
  vfDeliveryDays,
  vfDeliverySlots,
  vfReviewDeliverySelection,
  vfSelectDeliverySlot
} from '../../delivery/delivery-schedule.js';
import {vfDeliveryQuoted, vfErrors} from '../../delivery/delivery-validation.js';
import {mobile as vfMobile} from '../../../design-system/utils/input.js';
import {VF_MONEY, vfSeparator} from '../../pricing/formatting.js';
import {vfLoadLeaflet} from '../../../platform/browser/integrations/leaflet.js';
import {vfLocationText, vfValidLocation} from '../../delivery/location.js';
import {vfShell} from '../../shell/shell-props.js';
import {vfPromoCheck, vfSummaryRows} from '../../pricing/promotions.js';
import {vfPageRoute, vfRouteUrl} from '../../shell/routing.js';
import {VF_STORE, vfFeatures, vfPaymentMethods, vfCopyLanguage} from '../../store/store-config.js';
import {vfDayMonth, vfDayName, vfSlotLabel} from '../../delivery/time.js';
import {VF_NAV} from '../../../platform/browser/page-focus.js';
import {usePageLogic} from '../../shell/page-state.js';
import {vfNow} from '../../../platform/browser/environment.js';
import {useStorefrontPageLifecycle} from '../../shell/page-lifecycle.js';
import {useStorefrontApi, vfLiveStore} from '../../session/useStorefrontApi.js';
import {useStorefrontAnalytics} from '../../session/useStorefrontAnalytics.js';
// Two checkout steps share this page: the bag (bag/) and delivery details (bag/?step=delivery).
export function useBag(props) {
  const track = useStorefrontAnalytics();
  const getApi = useStorefrontApi();
  // The shell still uses the shared consent adapter. Standalone bag data belongs to this screen.
  const shellPage = usePageLogic(props);
  const [localBag, setLocalBag] = React.useState(() => ({
    lines: vfSampleBag(),
    priceChanges: {},
    cardAddition: null,
    delivery: {...VF_DELIVERY}
  }));
  const [vfAnnouncement, setAnnouncement] = React.useState('');
  const announce = props.store?.announce || setAnnouncement;
  useStorefrontPageLifecycle(props, 'bag', undefined, announce);
  const priceTimer = React.useRef(null);
  const [previewStep, setPreviewStep] = React.useState(null);
  const [submissionAttempts, setSubmissionAttempts] = React.useState(0);
  const submitted = submissionAttempts > 0;
  const [mapFailed, setMapFailed] = React.useState(false);
  const [locateFailed, setLocateFailed] = React.useState(false);
  const [promoForm, setPromoForm] = React.useState({
    draft: '',
    error: /** @type {Extract<ReturnType<typeof vfPromoCheck>, {error: string}> | null} */ (null)
  });
  const [removal, setRemoval] = React.useState(
    /** @type {{line?: ReturnType<typeof vfSampleBag>[number], index: number} | null} */ (null)
  );
  // Consume the displayed removal once, even before React commits the restored bag.
  const latestRemoval = React.useRef(null);
  React.useEffect(() => {
    if (!removal) return;
    if (removal.line) document.getElementById('vf-bag-undo')?.focus();
    else VF_NAV.focusAfterRemoval('.ag-line__remove', removal.index);
  }, [removal]);
  const ready = props.ready !== false;
  React.useEffect(
    () => () => {
      clearTimeout(priceTimer.current);
      priceTimer.current = null;
    },
    []
  );
  const recordRemoval = (line, index) => {
    const nextRemoval = {line: {...line}, index};
    latestRemoval.current = nextRemoval;
    setRemoval(nextRemoval);
  };
  const undoRemove = () => {
    if (!removal?.line || latestRemoval.current !== removal) return;
    latestRemoval.current = null;
    const {line, index} = removal;
    // Restore only this line so any other bag edits are preserved.
    if (props.store) props.store.restoreLine(line, index);
    else updateLines(lines => vfRestoreBagLine(lines, line, index));
    setRemoval({index});
  };

  const S = vfShell(shellPage, 'bag');
  const {fa, m, n} = S;
  const L = vfCopyLanguage(S.lang, S.localeSettings);
  const C = vfCopy(S);
  const st = props.store;
  const step = previewStep || vfPageRoute(props).step || 'bag';
  const onDelivery = step === 'delivery';
  const live = st ? st.bag : localBag.lines;
  const priceChanges = (st ? st.priceChanges : localBag.priceChanges) || {};
  const delivery = st ? st.delivery : localBag.delivery;
  const updateLines = change =>
    setLocalBag(current => ({...current, lines: change(current.lines)}));
  const update = patch => {
    if (st) st.setDelivery(deliveryPatch(delivery, patch));
    else
      setLocalBag(current => ({
        ...current,
        delivery: {...current.delivery, ...deliveryPatch(current.delivery, patch)}
      }));
  };
  const announcePrices = changes => {
    const text = [C.pricesChanged]
      .concat(
        changes.map(change =>
          C.priceChangedFor
            .replace(
              '{name}',
              vfTokenText(vfLineToken(live.find(line => line.id === change.id) || change))
            )
            .replace('{old}', VF_MONEY(change.from, props.lang === 'fa'))
            .replace('{new}', VF_MONEY(change.to, props.lang === 'fa'))
        )
      )
      .join(' ');
    // Let the page's heading announcement finish first.
    clearTimeout(priceTimer.current);
    priceTimer.current = setTimeout(() => announce(text), 100);
  };
  const reprice = (repriced = undefined) => {
    let changes;
    if (st) changes = st.reprice?.() || [];
    else {
      const result = repriced ?? vfRepriceLines(live);
      changes = result.changes;
      if (changes.length)
        setLocalBag(current => {
          const latest = current.lines === live ? result : vfRepriceLines(current.lines);
          return {
            ...current,
            lines: latest.lines,
            priceChanges: vfMergePriceChanges(current.priceChanges, latest.changes, latest.lines)
          };
        });
    }
    if (changes.length) announcePrices(changes);
    return changes;
  };
  const openBag = React.useEffectEvent(() => {
    const phone = vfAccountPhone();
    if (phone && !delivery.sender && !delivery.senderPhone) {
      const profile = vfAccountLoad(phone, props.lang).profile || {};
      update({sender: profile.name || '', senderPhone: phone});
    }
    const repriced = vfRepriceLines(live);
    // Also announce prices repriced during session restore or checkout.
    if (!reprice(repriced).length) {
      const pending = Object.entries(priceChanges).map(([id, change]) => ({id, ...change}));
      if (pending.length) announcePrices(pending);
    }
    if (step === 'bag')
      track?.event('view_cart', {
        items: vfLineItems(repriced.lines),
        value: repriced.lines.reduce((sum, line) => sum + line.unit * line.qty, 0)
      });
  });
  React.useEffect(() => {
    // The exported bag mounts before the browser's saved bag has been restored.
    if (ready) openBag();
  }, [ready]);

  const totals = vfTotals(live.filter(vfLineAvailable), delivery);
  const {sub, total} = totals;
  const z = vfZone(delivery.zone);
  const now = vfNow();
  const {date, slot, changed: scheduleChanged} = vfReviewDeliverySelection(delivery, now, live);
  const quoted = vfDeliveryQuoted(delivery);
  const deliveryHint = vfBagSameDay(live) ? vfDeliveryHint(z, fa) : '';
  const displayedTotal = quoted ? total : total - totals.fee;
  const cardAddition = st ? st.cardAddition : localBag.cardAddition;
  const quantitiesValid = live.every(line => vfLineQuantityValid(line, live));
  const invalid = {...vfErrors(delivery, live), slot: !!date && slot == null};
  const errors = C.errors;
  const serverErrors = st?.checkoutErrors?.delivery || {};
  const fieldError = (key, local = errors[key]) =>
    serverErrors[key] || (submitted && invalid[key] ? local : undefined);
  const pinned = vfValidLocation(delivery.location);
  // A signed-in customer can fill the delivery from an address saved in their account.
  const phone = vfAccountPhone();
  const tx = v => (typeof v === 'string' ? v : v[L] || v.en);
  const saved = phone ? vfAccountLoad(phone, S.lang).addresses : [];
  const zoneLabel = zone =>
    (fa ? zone.fa : zone.en) +
    vfSeparator(fa) +
    (vfFreeDelivery(zone.id, sub) ? C.free : m(zone.fee));
  // The handwritten card is an add-on (VF_ADDONS): a store without it has no card messages.
  const cardAddon = VF_ADDONS.find(addon => addon.id === 'card');
  const cardPrice = cardAddon ? m(cardAddon.price) : '';
  const missingCard = l => submitted && vfLineHasCard(l) && !String(l.card || '').trim();
  // Error summary rows in form order; each links to the field that needs attention.
  const problems = [
    ['name', 'vf-name', errors.name],
    ['phone', 'vf-phone', errors.phone],
    ['location', 'vf-map', errors.location],
    ['outside', 'vf-map', errors.outside],
    ['address', 'vf-address', mapFailed ? errors.addressFull : errors.address],
    ['slot', 'vf-slot', errors.slot]
  ]
    .filter(([key]) => invalid[key])
    .concat(
      live
        .map((l, i) =>
          vfLineHasCard(l) && !String(l.card || '').trim()
            ? [
                'cards',
                'vf-card-' + i,
                C.cardFor.replace('{name}', vfTokenText(vfLineToken(l))) + ': ' + errors.card
              ]
            : null
        )
        .filter(Boolean)
    )
    .concat(
      [
        ['sender', 'vf-sender', errors.sender],
        ['senderPhone', 'vf-sender-phone', errors.senderPhone]
      ].filter(([key]) => invalid[key])
    )
    .map(([, target, text]) => ({text, target}));
  const stepTo = next => {
    if (props.go) props.go({view: 'bag', step: next});
    else setPreviewStep(next);
  };
  const waOrder = vfOrderMessage(live, {...delivery, date, slot}, displayedTotal, L, {
    deliveryPending: !quoted,
    localeSettings: S.localeSettings
  });
  return {
    ...S,
    vfAnnouncement,
    waHref: live.length ? S.waWith(waOrder) : S.waHref,
    t: {
      ...S.t,
      ...C,
      total: quoted ? C.total : C.beforeDelivery,
      payNote: C.payNote.replace(
        '{methods}',
        vfPaymentMethods(vfLiveStore(getApi()))
          .map(method => C.payWays[method.id])
          .filter(Boolean)
          .join(fa ? '، ' : ', ')
          .replace(/(.*)(، |, )/, '$1' + C.payOr)
      )
    },
    onBag: !onDelivery,
    onDelivery,
    delivery,
    setName: value =>
      update({
        name: value
      }),
    setPhone: value =>
      update({
        phone: value
      }),
    setAddress: value =>
      update(mapFailed ? {address: value, location: delivery.location} : {address: value}),
    setSender: value =>
      update({
        sender: value
      }),
    setSenderPhone: value =>
      update({
        senderPhone: value
      }),
    nameError: fieldError('name'),
    phoneError: fieldError('phone'),
    senderError: fieldError('sender'),
    senderPhoneError: fieldError('senderPhone'),
    addressError:
      (mapFailed && serverErrors.location) ||
      fieldError('address', mapFailed ? errors.addressFull : errors.address),
    addressLabel: mapFailed ? C.addressFull : C.address2,
    addressHint: mapFailed ? undefined : C.addressHint,
    mapOk: !mapFailed,
    mapFailed,
    pinStatus: pinned
      ? C.pinSet.replace('{location}', vfLocationText(delivery.location, fa))
      : C.pinHint,
    pinError:
      fieldError('location') ||
      (invalid.outside ? errors.outside : locateFailed ? C.locateFailed : ''),
    // With a map, the pin decides the zone; the select is only the fallback when the map fails.
    zoneText: pinned && !invalid.outside ? zoneLabel(z) : '',
    zoneStatus: pinned && !invalid.outside ? C.zoneSet + deliveryHint : C.zonePending,
    hasSaved: saved.length > 0,
    // Guests can sign in to use saved addresses, then come back to this step.
    guest: !phone,
    signinHref: vfRouteUrl({lang: S.lang, view: 'signin', next: 'delivery'}),
    goSignin: e => {
      if (!props.go) return;
      e && e.preventDefault && e.preventDefault();
      props.go({view: 'signin', next: 'delivery'});
    },
    savedAddresses: saved.map(a => ({
      label: tx(a.label),
      on:
        tx(a.line) === delivery.address &&
        (!vfValidLocation(a.location) ||
          vfLocationText(a.location) === vfLocationText(delivery.location)),
      pick: () => {
        update({
          name: tx(a.recipient),
          phone: a.phone,
          zone: a.zone,
          address: tx(a.line),
          location: vfValidLocation(a.location) ? a.location : null,
          noMap: mapFailed
        });
      }
    })),
    // The delivery pin (LocationPicker) uses the store's map settings.
    map: {
      change: location => {
        setLocateFailed(false);
        update({location});
      },
      load: vfLoadLeaflet,
      tiles: {url: VF_STORE.map.tiles, attribution: VF_STORE.map.attribution},
      center: VF_STORE.map.center,
      zoom: VF_STORE.map.zoom,
      locateError: () => setLocateFailed(true),
      // A fallback left over from an earlier failed load no longer applies once the map is here.
      ready: () => delivery.noMap && update({noMap: false}),
      fail: () => {
        setMapFailed(true);
        update({noMap: true});
      }
    },
    problems: [
      ...[
        ['name', 'vf-name'],
        ['phone', 'vf-phone'],
        ['location', mapFailed ? 'vf-address' : 'vf-map'],
        ['address', 'vf-address'],
        ['date', 'vf-date'],
        ['slot', 'vf-slot']
      ]
        .filter(([key]) => serverErrors[key])
        .map(([key, target]) => ({text: serverErrors[key], target})),
      ...(submitted
        ? problems.filter(problem => !serverErrors.slot || problem.target !== 'vf-slot')
        : [])
    ],
    checkoutBagError: st?.checkoutErrors?.bag,
    deliveryReview: !date ? C.noDelivery : scheduleChanged ? C.deliveryChanged : '',
    preparationNotice: !vfBagSameDay(live) ? C.preparationNotice : '',
    dateError: serverErrors.date,
    slotError: fieldError('slot'),
    toDelivery: () => {
      if (live.some(l => !vfLineAvailable(l)) || !quantitiesValid) return;
      // A changed price stops here, beside its line, before the customer goes on.
      if (reprice().length) return;
      if (st) st.seenPrices?.();
      else if (Object.keys(priceChanges).length)
        setLocalBag(current => ({...current, priceChanges: {}}));
      st?.clearCheckoutBagError?.();
      stepTo('delivery');
    },
    backToBag: e => {
      e && e.preventDefault && e.preventDefault();
      stepTo('bag');
    },
    bagHref: vfRouteUrl({lang: S.lang, view: 'bag'}),
    stepClick: i => i === 0 && stepTo('bag'),
    next: () =>
      continueToPayment({
        track,
        reprice,
        go: props.go,
        live,
        quantitiesValid,
        delivery,
        store: st,
        total,
        serverErrors,
        problems,
        recordSubmissionAttempt: () => setSubmissionAttempts(attempts => attempts + 1),
        stepTo
      }),
    hasItems: live.length > 0,
    noItems: live.length === 0,
    removedMessage: removal?.line
      ? C.removed.replace('{name}', vfTokenText(vfLineToken(removal.line)))
      : '',
    undoRemove,
    steps: [C.s1, C.s2, C.s3, C.s4].map(label => ({
      label
    })),
    stepIndex: onDelivery ? 1 : 0,
    caption: (i, count, label) =>
      C.caption.replace('{n}', i).replace('{total}', count).replace('{label}', label),
    fmt: n,
    qtyLabels: {
      decrease: C.decrease,
      increase: C.increase,
      value: C.quantity
    },
    lines: live.map((l, i) => ({
      unavailable: !vfLineAvailable(l),
      unavailableLabel: fa
        ? 'ناموجود؛ برای ادامه از سبد حذف کنید'
        : 'Unavailable; remove to continue',
      image: vfProductImage(l, L),
      name: vfLineToken(l),
      meta: l[L][1] + vfSeparator(L) + C.labels.each + m(l.unit),
      note: String(l.card || '').trim()
        ? vfCardMessages([l], {}, L)
        : vfLineHasCard(l)
          ? C.cardNext
          : undefined,
      price: m(l.unit * l.qty),
      qty: l.qty,
      quantityMax: Math.max(1, vfLineQuantityMax(l, live)),
      stockWarning: !vfLineQuantityValid(l, live) ? C.stockChanged : '',
      priceNotice: priceChanges[l.id]
        ? C.priceChanged
            .replace('{old}', m(priceChanges[l.id].from))
            .replace('{new}', m(priceChanges[l.id].to))
        : '',
      setQty: q =>
        st ? st.setQty(l.id, q) : updateLines(lines => vfSetBagLineQuantity(lines, l.id, q)),
      remove: () => {
        recordRemoval(l, i);
        if (st) st.remove(l.id);
        else updateLines(lines => lines.filter(x => x.id !== l.id));
      }
    })),
    // Lines with a handwritten card need its message; the others can add one here.
    cardAddedMessage: cardAddition
      ? C.cardAdded.replace('{name}', vfTokenText(vfLineToken(cardAddition.line)))
      : '',
    undoCardLabel: cardAddition
      ? C.undoCard.replace('{name}', vfTokenText(vfLineToken(cardAddition.line)))
      : '',
    undoCard: () => {
      if (!cardAddition) return;
      if (st) st.undoCard();
      else
        setLocalBag(current =>
          current.cardAddition === cardAddition
            ? {
                ...current,
                lines: vfUndoCardAddition(current.lines, cardAddition),
                cardAddition: null
              }
            : current
        );
      VF_NAV.focusById('vf-add-card-' + cardAddition.line.id);
    },
    cardsShown: !!cardAddon || live.some(vfLineHasCard),
    cardLines: live.map((l, i) => ({
      id: 'vf-card-' + i,
      addButtonId: 'vf-add-card-' + l.id,
      hasCard: vfLineHasCard(l),
      noCard: !vfLineHasCard(l) && !!cardAddon,
      label: C.cardFor.replace('{name}', vfTokenText(vfLineToken(l))),
      name: vfLineToken(l),
      detail: l[L][1],
      value: l.card || '',
      error: missingCard(l) ? errors.card : undefined,
      setCard: value =>
        st
          ? st.setCard(l.id, value)
          : updateLines(lines => lines.map(x => (x.id === l.id ? {...x, card: value} : x))),
      addLabel: C.addCard.replace('{price}', cardPrice),
      addAria: C.addCardLabel
        .replace('{price}', cardPrice)
        .replace('{name}', vfTokenText(vfLineToken(l))),
      add: () => {
        if (st) st.addCard(l.id);
        else
          setLocalBag(current => {
            const added = vfAddCard(current.lines, l.id);
            return added ? {...current, ...added} : current;
          });
        setTimeout(() => VF_NAV.focusById('vf-card-' + i), 0);
      }
    })),
    zone: delivery.zone,
    setZone: value =>
      update({
        zone: value
      }),
    zoneHint: deliveryHint,
    zones: VF_ZONES.map(zone => ({
      value: zone.id,
      label: zoneLabel(zone)
    })),
    days: vfDeliveryDays(delivery.zone, now, live).map(day => {
      const off = day.soldOut || day.pastCutoff || day.noOpenSlots;
      return {
        label: vfDayName(day, S.lang),
        desc: day.soldOut
          ? C.soldOut
          : day.pastCutoff
            ? C.pastCutoff.replace('{time}', vfDeliveryCutoff(z, fa))
            : day.noOpenSlots
              ? C.slotClosed
              : vfDayMonth(day.date, S.lang),
        value: day.iso,
        off
      };
    }),
    slots: vfDeliverySlots(date, now).map(({start, end, closed}) => ({
      label: vfSlotLabel(start, end, fa),
      desc: closed ? C.slotClosed : undefined,
      value: String(start),
      off: closed
    })),
    date,
    setDate: iso => update({date: iso, slot: null}),
    slot: slot == null ? null : String(slot),
    setSlot: value => {
      const selection = vfSelectDeliverySlot(delivery, date, value, vfNow(), live);
      if (selection) update(selection);
    },
    summary: live.map(l => ({
      image: vfProductImage(l, L),
      name: vfLineToken(l),
      meta: l[L][1] + ' · × ' + n(l.qty),
      total: m(l.unit * l.qty)
    })),
    totalLabel: m(displayedTotal),
    promoDraft: promoForm.draft,
    setPromoDraft: draft => setPromoForm({draft, error: null}),
    // PromoCodeField moves focus: to the field when a code is refused or removed, to Remove when
    // one applies.
    applyPromo: code => {
      const check = vfPromoCheck(code, sub);
      if ('error' in check) {
        setPromoForm(current => ({...current, error: check}));
        return;
      }
      update({promo: check.promo.code});
      setPromoForm({draft: '', error: null});
    },
    promoError: promoForm.error
      ? promoForm.error.error === 'min'
        ? C.promoMin.replace('{min}', m(promoForm.error.min))
        : C.promoUnknown
      : undefined,
    promoShown: !onDelivery && vfFeatures().promoCodes,
    // How far the subtotal is from free delivery, while the chosen zone can deliver free.
    freeDelivery:
      quoted && VF_FREE_DELIVERY_ZONES.includes(z.id)
        ? {
            label:
              sub >= VF_FREE_DELIVERY_THRESHOLD
                ? C.freeReached
                : C.freeLeft.replace('{amount}', m(VF_FREE_DELIVERY_THRESHOLD - sub)),
            value: Math.min(sub, VF_FREE_DELIVERY_THRESHOLD),
            max: VF_FREE_DELIVERY_THRESHOLD,
            valueLabel: C.freeOf
              .replace('{sub}', m(sub))
              .replace('{threshold}', m(VF_FREE_DELIVERY_THRESHOLD)),
            done: sub >= VF_FREE_DELIVERY_THRESHOLD
          }
        : null,
    promoStatus: (() => {
      const promo = VF_PROMOS.find(p => p.code === delivery.promo);
      if (!promo) return '';
      return (
        totals.discount
          ? C.promoOn.replace('{percent}', n(promo.percent))
          : C.promoPaused.replace('{min}', m(promo.min))
      ).replace('{code}', promo.code);
    })(),
    removePromo: () =>
      update({
        promo: ''
      }),
    sums: vfSummaryRows(
      quoted ? totals : {...totals, fee: 0, total: displayedTotal},
      delivery.promo,
      {...C, discount: S.t.discount, balanceDiscount: S.t.balanceDiscount},
      m,
      S.n
    ).map(row =>
      !quoted && row.label === C.fee
        ? {...row, value: C.feePending}
        : !quoted && row.strong
          ? {...row, label: C.beforeDelivery}
          : row
    ),
    restore: e => {
      e && e.preventDefault && e.preventDefault();
      if (st) {
        st.reset();
        return;
      }
      updateLines(() => vfSampleBag());
    }
  };
}

function deliveryPatch(delivery, patch) {
  // A pin inside a delivery zone sets the zone, fee and cut-off.
  if (!patch.location || delivery.noMap) return patch;
  const zone = vfZoneAt(patch.location);
  return zone ? {...patch, zone} : patch;
}

function continueToPayment({
  track,
  reprice,
  go,
  live,
  quantitiesValid,
  delivery,
  store,
  total,
  serverErrors,
  problems,
  recordSubmissionAttempt,
  stepTo
}) {
  if (live.some(l => !vfLineAvailable(l)) || !quantitiesValid) return;

  // A price that changed while the form was open goes back to the bag, beside its line.
  if (reprice().length) {
    stepTo('bag');
    return;
  }

  // Recheck at click time too: the customer may have left this form open past the cutoff.
  const {
    date: currentDate,
    slot: currentSlot,
    changed
  } = vfReviewDeliverySelection(delivery, vfNow(), live);
  // Refresh the rendered schedule even if an earlier attempt already showed validation errors.
  recordSubmissionAttempt();
  if (changed) {
    VF_NAV.focusById('vf-delivery-changed');
    return;
  }
  if (Object.keys(serverErrors).length) {
    VF_NAV.focusById('vf-errors');
    return;
  }
  if (problems.length || currentSlot == null) {
    // One problem goes straight to its field; several go to the summary that lists them.
    // The map can't carry aria-invalid, so it is focused directly.
    if (problems.length > 1 || currentSlot == null) VF_NAV.focusById('vf-errors');
    else if (problems[0].target === 'vf-map') VF_NAV.focusById('vf-map');
    else VF_NAV.focusFirstInvalid();
    return;
  }

  if (store)
    store.setDelivery({
      ...delivery,
      date: currentDate,
      slot: currentSlot,
      phone: vfMobile(delivery.phone),
      senderPhone: vfMobile(delivery.senderPhone)
    });

  const items = vfLineItems(live.filter(vfLineAvailable));
  track?.event('add_shipping_info', {
    items,
    value: total,
    shipping_tier: delivery.zone
  });
  track?.event('begin_checkout', {items, value: total});
  go?.('checkout');
}
