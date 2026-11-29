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
  vfRepriceLines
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
  vfDeliveryDate,
  vfBagSameDay,
  vfDeliveryDays,
  vfDeliverySlot,
  vfDeliverySlots
} from '../../delivery/delivery-schedule.js';
import {vfDeliveryQuoted, vfErrors} from '../../delivery/delivery-validation.js';
import {mobile as vfMobile} from '../../../design-system/utils/input.js';
import {VF_FA_DIGITS, VF_MONEY, vfSeparator} from '../../pricing/formatting.js';
import {vfLoadLeaflet} from '../../../platform/browser/integrations/leaflet.js';
import {vfLocationText, vfValidLocation} from '../../delivery/location.js';
import {vfShell} from '../../shell/shell-props.js';
import {vfPromoCheck, vfSummaryRows} from '../../pricing/promotions.js';
import {vfPageRoute, vfRouteUrl} from '../../shell/routing.js';
import {VF_STORE, vfFeatures, vfPaymentMethods} from '../../store/store-config.js';
import {vfDayMonth, vfDayName, vfSlotLabel} from '../../delivery/time.js';
import {VF_NAV} from '../../../platform/browser/page-focus.js';
import {usePageLogic} from '../../shell/page-state.js';
import {vfNow} from '../../../platform/browser/environment.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {vfRuntime} from '../../../platform/browser/runtime.js';
// Two checkout steps share this page: the bag (bag/) and delivery details (bag/?step=delivery).
// The page: its state (applied at once, as the logic reads it back), effects and the values
// its View renders.
export function useBag(props) {
  const priceTimer = React.useRef(null);
  const page = usePageLogic(props, page => {
    page.state = {
      lines: vfSampleBag(),
      priceChanges: {},
      cardAddition: null,
      step: null,
      delivery: {
        ...VF_DELIVERY
      }
    };
    page._lines = change => {
      page.setState(prev => ({lines: change(prev.lines)}));
    };
    // Prices the bag from the current catalog (on opening and before each step on) and announces
    // what changed. Returns the changes, so a step can stop and show the new prices first.
    page._reprice = () => {
      const st = page.props.store;
      let changes = [];
      if (st) changes = st.reprice ? st.reprice() : [];
      else {
        const repriced = vfRepriceLines(page.state.lines);
        changes = repriced.changes;
        if (changes.length)
          page.setState(prev => ({
            lines: repriced.lines,
            priceChanges: vfMergePriceChanges(prev.priceChanges, changes, repriced.lines)
          }));
      }
      if (changes.length) page._announcePrices(changes);
      return changes;
    };
    page._announcePrices = changes => {
      const fa = page.props.lang === 'fa';
      const C = vfCopy(vfShell(page, 'bag'));
      const lines = page.props.store ? page.props.store.bag : page.state.lines;
      const text = [C.pricesChanged]
        .concat(
          changes.map(change =>
            C.priceChangedFor
              .replace(
                '{name}',
                vfTokenText(vfLineToken(lines.find(line => line.id === change.id) || change))
              )
              .replace('{old}', VF_MONEY(change.from, fa))
              .replace('{new}', VF_MONEY(change.to, fa))
          )
        )
        .join(' ');
      // After the page's own heading announcement (made 40ms after a new view renders), so a
      // navigation into the bag doesn't replace it.
      clearTimeout(priceTimer.current);
      priceTimer.current = setTimeout(() => {
        const st = page.props.store;
        if (st && st.announce) st.announce(text);
        else page.setState({vfAnnouncement: text});
      }, 100);
    };
    // The customer saw the new prices and continued: their notices are done.
    page._seenPrices = () => {
      const st = page.props.store;
      if (st) st.seenPrices && st.seenPrices();
      else if (Object.keys(page.state.priceChanges).length) page.setState({priceChanges: {}});
    };
    page._update = patch => {
      const st = page.props.store;
      // A pin inside a delivery zone sets the zone, and with it the fee and cut-off.
      if (patch.location && !page._delivery().noMap && vfZoneAt(patch.location))
        patch = {...patch, zone: vfZoneAt(patch.location)};
      if (st) st.setDelivery(patch);
      else
        page.setState(prev => ({
          delivery: {
            ...prev.delivery,
            ...patch
          }
        }));
    };
    page._delivery = () => {
      return page.props.store ? page.props.store.delivery : page.state.delivery;
    };
    // A signed-in customer's own name and mobile fill "Your details" when they are empty.
    page._prefillSender = () => {
      const phone = vfAccountPhone(),
        d = page._delivery();
      if (!phone || d.sender || d.senderPhone) return;
      const profile = vfAccountLoad(phone, page.props.lang === 'fa' ? 'fa' : 'en').profile || {};
      page._update({sender: profile.name || '', senderPhone: phone});
    };
  });
  useStorefrontPage(page, 'bag');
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
  React.useEffect(() => {
    // The exported bag mounts before the browser's saved bag has been restored.
    if (ready) vfOpenBag(page);
  }, [page, ready]);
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
    else page._lines(lines => [...lines.slice(0, index), line, ...lines.slice(index)]);
    setRemoval({index});
  };

  const fa = page.props.lang === 'fa';
  const L = fa ? 'fa' : 'en';
  const S = vfShell(page, 'bag');
  const s = page.state;
  const m = v => VF_MONEY(v, fa);
  const n = v => (fa ? VF_FA_DIGITS(v) : String(v));
  const C = vfCopy(S);
  const st = page.props.store;
  const step = s.step || vfPageRoute(page.props).step || 'bag';
  const onDelivery = step === 'delivery';
  const live = st ? st.bag : s.lines;
  const priceChanges = (st ? st.priceChanges : s.priceChanges) || {};
  const delivery = st ? st.delivery : s.delivery;
  const totals = vfTotals(live.filter(vfLineAvailable), delivery);
  const {sub, total} = totals;
  const z = vfZone(delivery.zone);
  const now = vfNow();
  const date = vfDeliveryDate(delivery, now, live);
  const slot = vfDeliverySlot(delivery, now, live);
  const quoted = vfDeliveryQuoted(delivery);
  const deliveryHint = vfBagSameDay(live) ? vfDeliveryHint(z, fa) : '';
  const displayedTotal = quoted ? total : total - totals.fee;
  const cardAddition = st ? st.cardAddition : s.cardAddition;
  const quantitiesValid = live.every(line => vfLineQuantityValid(line, live));
  const invalid = {...vfErrors(delivery, live), slot: !!date && slot == null};
  const update = patch => page._update(patch);
  const errors = C.errors;
  const serverErrors = st?.checkoutErrors?.delivery || {};
  const fieldError = (key, local = errors[key]) =>
    serverErrors[key] || (submitted && invalid[key] ? local : undefined);
  const pinned = vfValidLocation(delivery.location);
  // A signed-in customer can fill the delivery from an address saved in their account.
  const phone = vfAccountPhone();
  const tx = v => (typeof v === 'string' ? v : v[L] || v.en);
  const saved = phone ? vfAccountLoad(phone, L).addresses : [];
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
    if (page.props.go) page.props.go({view: 'bag', step: next});
    else page.setState({step: next});
  };
  const waOrder = vfOrderMessage(live, {...delivery, date, slot}, displayedTotal, L, {
    deliveryPending: !quoted
  });
  return {
    ...S,
    waHref: live.length ? S.waWith(waOrder) : S.waHref,
    t: {
      ...S.t,
      ...C,
      total: quoted ? C.total : C.beforeDelivery,
      payNote: C.payNote.replace(
        '{methods}',
        vfPaymentMethods()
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
    signinHref: vfRouteUrl({lang: L, view: 'signin', next: 'delivery'}),
    goSignin: e => {
      if (!page.props.go) return;
      e && e.preventDefault && e.preventDefault();
      page.props.go({view: 'signin', next: 'delivery'});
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
        page._update({location});
      },
      load: vfLoadLeaflet,
      tiles: {url: VF_STORE.map.tiles, attribution: VF_STORE.map.attribution},
      center: VF_STORE.map.center,
      zoom: VF_STORE.map.zoom,
      locateError: () => setLocateFailed(true),
      // A fallback left over from an earlier failed load no longer applies once the map is here.
      ready: () => page._delivery().noMap && page._update({noMap: false}),
      fail: () => {
        setMapFailed(true);
        page._update({noMap: true});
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
    deliveryReview: !date
      ? C.noDelivery
      : deliverySelectionChanged(delivery, date, slot)
        ? C.deliveryChanged
        : '',
    preparationNotice: !vfBagSameDay(live) ? C.preparationNotice : '',
    dateError: serverErrors.date,
    slotError: fieldError('slot'),
    toDelivery: () => {
      if (live.some(l => !vfLineAvailable(l)) || !quantitiesValid) return;
      // A changed price stops here, beside its line, before the customer goes on.
      if (page._reprice().length) return;
      page._seenPrices();
      st?.clearCheckoutBagError?.();
      stepTo('delivery');
    },
    backToBag: e => {
      e && e.preventDefault && e.preventDefault();
      stepTo('bag');
    },
    bagHref: vfRouteUrl({lang: L, view: 'bag'}),
    stepClick: i => i === 0 && stepTo('bag'),
    next: () =>
      continueToPayment(page, {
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
    fmt: fa ? v => VF_FA_DIGITS(v) : v => String(v),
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
        st
          ? st.setQty(l.id, q)
          : page._lines(lines =>
              lines.map(x =>
                x.id === l.id
                  ? {...x, qty: Math.max(1, Math.min(q, vfLineQuantityMax(x, lines)))}
                  : x
              )
            ),
      remove: () => {
        recordRemoval(l, i);
        if (st) st.remove(l.id);
        else page._lines(lines => lines.filter(x => x.id !== l.id));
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
        page.setState({
          lines: vfUndoCardAddition(page.state.lines, cardAddition),
          cardAddition: null
        });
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
          : page._lines(lines => lines.map(x => (x.id === l.id ? {...x, card: value} : x))),
      addLabel: C.addCard.replace('{price}', cardPrice),
      addAria: C.addCardLabel
        .replace('{price}', cardPrice)
        .replace('{name}', vfTokenText(vfLineToken(l))),
      add: () => {
        if (st) st.addCard(l.id);
        else {
          const added = vfAddCard(page.state.lines, l.id);
          if (added) page.setState(added);
        }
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
        label: vfDayName(day, fa),
        desc: day.soldOut
          ? C.soldOut
          : day.pastCutoff
            ? C.pastCutoff.replace('{time}', vfDeliveryCutoff(z, fa))
            : day.noOpenSlots
              ? C.slotClosed
              : vfDayMonth(day.date, fa),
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
      const pickedAt = vfNow();
      if (date !== vfDeliveryDate(delivery, pickedAt, live)) return;
      const chosen = vfDeliverySlots(date, pickedAt).find(({start}) => String(start) === value);
      if (chosen && !chosen.closed) update({date, slot: chosen.start});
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
      page.setState({
        lines: vfSampleBag()
      });
    }
  };
}

function vfOpenBag(page) {
  page._prefillSender();
  const st = page.props.store;
  // Prices repriced before opening, during session restore or checkout, are announced too.
  if (!page._reprice().length) {
    const pending = (st ? st.priceChanges : page.state.priceChanges) || {};
    const changes = Object.entries(pending).map(([id, change]) => ({id, ...change}));
    if (changes.length) page._announcePrices(changes);
  }
  const lines = vfRepriceLines(st ? st.bag : page.state.lines).lines;
  if ((page.state.step || vfPageRoute(page.props).step || 'bag') === 'bag')
    vfRuntime.track.event('view_cart', {
      items: vfLineItems(lines),
      value: lines.reduce((sum, line) => sum + line.unit * line.qty, 0)
    });
}

function deliverySelectionChanged(delivery, day, slot) {
  return (
    !day || (!!delivery.date && (delivery.date !== day || (delivery.slot != null && slot == null)))
  );
}

function continueToPayment(
  page,
  {
    live,
    quantitiesValid,
    delivery,
    store,
    total,
    serverErrors,
    problems,
    recordSubmissionAttempt,
    stepTo
  }
) {
  if (live.some(l => !vfLineAvailable(l)) || !quantitiesValid) return;

  // A price that changed while the form was open goes back to the bag, beside its line.
  if (page._reprice().length) {
    stepTo('bag');
    return;
  }

  // Recheck at click time too: the customer may have left this form open past the cutoff.
  const clickTime = vfNow();
  const currentDate = vfDeliveryDate(delivery, clickTime, live);
  const currentSlot = vfDeliverySlot(delivery, clickTime, live);
  // Refresh the rendered schedule even if an earlier attempt already showed validation errors.
  recordSubmissionAttempt();
  if (deliverySelectionChanged(delivery, currentDate, currentSlot)) {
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
  vfRuntime.track.event('add_shipping_info', {
    items,
    value: total,
    shipping_tier: delivery.zone
  });
  vfRuntime.track.event('begin_checkout', {items, value: total});
  if (page.props.go) page.props.go('checkout');
}
