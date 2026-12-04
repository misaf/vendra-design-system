// Page behavior. Edit here, then run npm run build.
import React from 'react';
import {
  vfAccountLocale,
  vfAccountPhone,
  vfClearPrivateSession,
  vfCustomerId
} from '../customer/account-data.js';
import {vfProductIds} from '../catalog/catalog.js';
import {
  vfLineItems,
  vfLineToken,
  vfAddCard,
  vfUndoCardAddition,
  vfSampleBag
} from '../cart/cart-lines.js';
import {
  vfAddBagLine,
  vfSetBagLineQuantity,
  vfMergePriceChanges,
  vfReorderBag,
  vfRepriceLines,
  vfRestoreBagLine,
  vfReceiveBag
} from '../cart/cart-lines.js';
import {vfLanguage} from '../store/store-config.js';
import {vfCheckoutBlocked, vfCheckoutFallback} from '../checkout/checkout-guard.js';
import {vfGuestCustomers, vfRestoreCustomer} from '../customer/customer-draft.js';
import {vfTenant} from '../../platform/tenant/tenant.js';
import {
  VF_ROUTES,
  VF_ROUTE_EXTRA,
  vfAppBase,
  vfInApp,
  vfReadRoute,
  vfRouteUrl
} from '../shell/routing.js';
import {vfOnServer} from '../../platform/browser/environment.js';
import {
  vfCheckoutSnapshot,
  vfCompleteSessionOrder,
  vfSwitchSessionCustomer
} from './customer-transitions.js';
import {createSavedSync} from '../customer/saved/saved-sync.js';
import {vfPersistSession, vfReadSession, vfSessionCustomer} from './session-storage.js';

const VF_BAG0 = vfSampleBag();
// One session for the whole site, whichever page it was opened on.
const VF_SESSION = 'vendra-template:' + vfAppBase();

// The account needs a signed-in phone; signed-out customers see sign-in instead.
function vfGuardRoute(state, r) {
  // Back from the bank, checkout always opens: it says what happened to the payment, even in a tab
  // that no longer holds the bag.
  if (r.view === 'checkout' && !r.paymentOrder && vfCheckoutBlocked(state))
    return vfCheckoutFallback(state, r.lang);
  if (r.view === 'account' && !vfAccountPhone()) return {lang: r.lang, view: 'signin'};
  return null;
}
// The return page belongs to this search history entry, so Back/Forward and reloads keep its
// original context. Only an internal, validated route can be used as the close destination.
function vfSearchReturnRoute(settings) {
  if (vfOnServer()) return null;
  const value = history.state?.vfSearchReturn;
  if (typeof value !== 'string' || !vfInApp(value)) return null;
  const route = vfReadRoute(value, settings);
  return route.view === 'search' ? null : route;
}
function vfSiteInitial(props, address = props.initialUrl) {
  const saved = vfReadSession(VF_SESSION);
  const customerId = vfCustomerId();
  const privateState = vfRestoreCustomer(vfSessionCustomer(saved, customerId));
  let route = vfReadRoute(address, props.localeSettings);
  if (route.view === 'home' && props.start) route = {...route, view: props.start};
  const bag = vfReceiveBag(
    {bag: saved.bag, priceChanges: saved.priceChanges},
    route.lines,
    VF_BAG0
  );
  const handedIds = route.ids ? vfProductIds(route.ids.split(',')) : [];
  route = {...route, lines: undefined, ids: undefined};
  const initial = {
    ...privateState,
    customerId,
    customers: customerId === 'guest' ? vfGuestCustomers(saved.customers) : saved.customers || {},
    route: route.view,
    routeInfo: route,
    searchReturn: route.view === 'search' ? vfSearchReturnRoute(props.localeSettings) : null,
    lang: route.lang
      ? route.lang
      : vfLanguage(vfAccountLocale() || props.lang, props.localeSettings),
    ...bag,
    saved: [
      ...new Set([
        ...(Array.isArray(privateState.saved)
          ? vfProductIds(privateState.saved)
          : handedIds.length || Array.isArray(saved.saved)
            ? []
            : ['VF-8RD5WN', 'VF-4CJ6ZB', 'VF-9FA2KE']),
        ...handedIds
      ])
    ],
    cardAddition: null,
    ready: false,
    checkoutPending: false,
    checkoutErrors: null,
    checkoutNotice: null,
    announcement: ''
  };
  // Checkout without a bag or delivery details opens the step the customer needs straight away, as
  // the account opens sign-in (the build's prerendered checkout is that step for a first visit).
  const guarded = vfGuardRoute(initial, route);
  if (guarded) {
    route = vfReadRoute(vfRouteUrl(guarded), props.localeSettings);
    Object.assign(initial, {route: route.view, routeInfo: route});
  }
  return initial;
}
function previewAt(address) {
  const query = new URL(address, 'http://localhost').searchParams;
  const name = query.get('page');
  if (!VF_ROUTES.includes(name)) return null;
  return {name, lang: query.get('lang')};
}

// One browser session serves the route, cart and private customer state. Its transitions must
// settle synchronously so navigation and delayed responses can read the latest snapshot.
function createBrowserSession(initialProps) {
  let snapshot = vfSiteInitial(initialProps);
  const listeners = new Set();
  const getSnapshot = () => snapshot;
  function update(change) {
    const patch = typeof change === 'function' ? change(snapshot) : change;
    if (!patch) return;
    snapshot = {...snapshot, ...patch};
    listeners.forEach(listener => listener());
  }
  function subscribe(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }
  const signedOutCustomers = new Set();
  const savedSync = createSavedSync({getSnapshot, update}, initialProps.getApi, initialProps.track);
  let lastAddress;
  let pendingSearch;

  function syncCustomer(props, {continueCheckout = false} = {}) {
    const customerId = vfCustomerId(),
      current = getSnapshot();
    if (customerId === current.customerId) return;
    const {patch, signedOut} = vfSwitchSessionCustomer(current, customerId, continueCheckout);
    if (customerId === 'guest') {
      // Checkouts these customers submitted may still answer; their completions are dropped.
      signedOut.forEach(id => signedOutCustomers.add(id));
      vfClearPrivateSession();
    } else signedOutCustomers.delete(customerId);
    savedSync.reset();
    update(patch);
    savedSync.load();
    const {routeInfo, route} = getSnapshot();
    const guarded = vfGuardRoute(getSnapshot(), {...routeInfo, view: route});
    if (guarded) navigate(props, guarded, true);
  }

  function navigate(props, input, replace = false) {
    syncCustomer(props);
    const candidate =
      typeof input === 'string'
        ? {
            lang: getSnapshot().lang,
            view: input,
            ...VF_ROUTE_EXTRA[input]
          }
        : {
            lang: getSnapshot().lang,
            ...input
          };

    const route = vfReadRoute(vfRouteUrl(candidate), props.localeSettings);
    const final = vfGuardRoute(getSnapshot(), route) || route;
    const url = vfRouteUrl(final);
    const previous = getSnapshot().routeInfo;
    const searchReturn =
      final.view !== 'search'
        ? null
        : previous.view === 'search'
          ? getSnapshot().searchReturn
          : previous;
    pendingSearch = searchReturn && {url, route: searchReturn};
    props.navigate?.(url, {
      replace,
      scroll: !(replace && final.view === 'search' && previous.view === 'search'),
      document: final.view === 'track' && !!final.id
    });
  }

  // Next.js commits the address first. Apply query-backed state from that address on push,
  // replace, Back, and Forward, using the same path as a direct visit.
  function receiveAddress(props, address) {
    if (!getSnapshot().ready || address === lastAddress) return;
    lastAddress = address;
    const route = vfReadRoute(address, props.localeSettings);
    const guarded = vfGuardRoute(getSnapshot(), route);
    if (guarded) {
      navigate(props, guarded, true);
      return;
    }
    const pending = pendingSearch;
    if (pending?.url === address) {
      history.replaceState(
        {...history.state, vfSearchReturn: vfRouteUrl(pending.route)},
        '',
        address
      );
      pendingSearch = null;
    }
    const handover = route.lines ? vfReceiveBag(getSnapshot(), route.lines) : {};
    if (route.ids)
      savedSync.setSaved([
        ...new Set([...getSnapshot().saved, ...vfProductIds(route.ids.split(','))])
      ]);
    update({
      ...handover,
      route: route.view,
      routeInfo: route,
      searchReturn: route.view === 'search' ? vfSearchReturnRoute(props.localeSettings) : null,
      lang: route.lang || props.lang,
      preview: previewAt(address)
    });
    if (route.lines || route.ids) {
      vfPersistSession(VF_SESSION, getSnapshot());
      navigate(props, {...route, lines: undefined, ids: undefined}, true);
    }
  }

  function restoreAddress(props, address) {
    if (getSnapshot().ready) return;
    lastAddress = address;
    const initial = vfSiteInitial(props, address);
    update({...initial, ready: true, preview: previewAt(address)});
    if (initial.customerId === 'guest') vfClearPrivateSession();
    vfPersistSession(VF_SESSION, initial);
    savedSync.load();
    const requested = vfReadRoute(address, props.localeSettings);
    const canonical = vfRouteUrl(initial.routeInfo);
    if (
      initial.route !== requested.view ||
      requested.lines ||
      requested.ids ||
      (['product', 'post'].includes(requested.view) &&
        new URL(address, location.href).pathname !== new URL(canonical, location.href).pathname)
    )
      navigate(props, initial.routeInfo, true);
  }

  return {
    getSnapshot,
    update,
    subscribe,
    savedSync,
    navigate,
    receiveAddress,
    restoreAddress,
    syncCustomer,
    completeOrder: order =>
      update(current => vfCompleteSessionOrder(current, order, signedOutCustomers))
  };
}

/**
 * @param {{lang: string, getApi: import('./useStorefrontApi.js').GetStorefrontApi, initialUrl?: string, tenant?: string, start?: string,
 * track: import('./useStorefrontAnalytics.js').VfTracker | null,
 * localeSettings?: import('../store/locale-settings.js').StorefrontLocaleSettings,
 * navigate?: (url: string, options: {replace?: boolean, scroll?: boolean, document?: boolean}) => void}} props
 */
export function useStorefrontSession(props) {
  const [session] = React.useState(() => createBrowserSession(props));
  const {getSnapshot, subscribe, savedSync} = session;
  const snapshot = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const syncFromStorage = React.useEffectEvent(() => session.syncCustomer(props));
  const navigateFromTest = React.useEffectEvent((input, replace) =>
    session.navigate(props, input, replace)
  );
  React.useEffect(
    function mountStorefrontSession() {
      // The test bridge exposes the same session operations while this root is mounted.
      const bridge = {
        get state() {
          return getSnapshot();
        },
        setState: session.update,
        navigate(input, replace) {
          navigateFromTest(input, replace);
        },
        savedSync
      };
      window.__vfSite = bridge;
      savedSync.mount();
      const customerChanged = event => {
        if (event.key === 'vf-account-phone' || event.key == null) syncFromStorage();
      };
      window.addEventListener('storage', customerChanged);
      return () => {
        savedSync.unmount();
        window.removeEventListener('storage', customerChanged);
        if (window.__vfSite === bridge) delete window.__vfSite;
      };
    },
    [getSnapshot, savedSync, session]
  );
  const lastPageView = React.useRef(null);
  React.useEffect(function reportPageView() {
    // The address layout effect can update the session before this effect runs.
    const {ready, lang, route} = getSnapshot();
    if (!ready) return;
    // Read the committed browser path, including the base path. Query-only changes can
    // contain private inputs and do not count as another view.
    const path = location.pathname;
    const key = route + ' ' + path;
    if (lastPageView.current === key) return;
    lastPageView.current = key;
    props.track?.event('page_view', {language: lang, page_type: route, page_path: path});
  });
  // Persist the current browser session after each commit.
  React.useEffect(function commitStorefrontSession() {
    if (!getSnapshot().ready) return;
    if (getSnapshot().customerId !== vfCustomerId()) {
      session.syncCustomer(props);
      return;
    }
    vfPersistSession(VF_SESSION, getSnapshot());
  });
  return sessionValues(props, snapshot, session);
}

function sessionValues(props, s, session) {
  const {track} = props;
  const {getSnapshot, update, savedSync} = session;
  const navigate = (input, replace) => session.navigate(props, input, replace);
  return {
    ready: !!s.ready,
    preview: s.preview,
    restoreAddress: address => session.restoreAddress(props, address),
    receiveAddress: address => session.receiveAddress(props, address),
    integrationError: !!s.integrationError,
    integrationErrorText:
      s.lang === 'fa'
        ? 'همگام‌سازی انجام نشد؛ اطلاعات محلی حفظ شده است.'
        : 'Server sync failed; your local data is kept.',
    routeInfo: s.routeInfo,
    lang: s.lang,
    localeSettings: props.localeSettings,
    tenant: vfTenant(props.tenant),
    setLang: l =>
      navigate(
        {
          ...s.routeInfo,
          view: s.route,
          lang: l
        },
        true
      ),
    announcement: s.announcement,
    checkoutNotice: s.checkoutNotice
      ? {
          title:
            s.lang === 'fa'
              ? 'سفارش قبلی ثبت شد. تغییرات تازه سبد شما حفظ شده‌اند.'
              : 'Your earlier order was placed. Your newer bag changes are kept.',
          label: s.lang === 'fa' ? 'مشاهده سفارش' : 'View order',
          href: vfRouteUrl({lang: s.lang, view: 'track', id: s.checkoutNotice.id})
        }
      : null,
    dismissCheckoutNotice: () => update({checkoutNotice: null}),
    bagCount: s.bag.reduce((count, line) => count + line.qty, 0),
    store: {
      customerId: s.customerId,
      syncCustomer: options => session.syncCustomer(props, options),
      bag: s.bag,
      priceChanges: s.priceChanges,
      // Prices the bag from the current catalog and returns what changed, so a step can stop and
      // show the new prices before the customer continues.
      reprice: () => {
        const {lines, changes} = vfRepriceLines(getSnapshot().bag);
        if (changes.length)
          update(current => ({
            order: null,
            bag: lines,
            priceChanges: vfMergePriceChanges(current.priceChanges, changes, lines)
          }));
        return changes;
      },
      // The customer has seen the new prices and continued.
      seenPrices: () =>
        Object.keys(getSnapshot().priceChanges).length && update({priceChanges: {}}),
      saved: s.saved,
      delivery: s.delivery,
      checkoutPending: s.checkoutPending,
      checkoutErrors: s.checkoutErrors,
      setCheckoutErrors: errors => update({checkoutErrors: errors}),
      clearCheckoutBagError: () =>
        update(current =>
          current.checkoutErrors?.bag
            ? {checkoutErrors: {...current.checkoutErrors, bag: ''}}
            : null
        ),
      beginCheckout: () => {
        if (getSnapshot().checkoutPending) return false;
        update({checkoutPending: true});
        return true;
      },
      endCheckout: () => update({checkoutPending: false}),
      checkoutSnapshot: vfCheckoutSnapshot(s),
      orders: s.orders,
      paymentDraft: s.paymentDraft,
      setPaymentDraft: changeDraft =>
        update(current =>
          current.customerId === s.customerId
            ? {paymentDraft: {...current.paymentDraft, ...changeDraft(current.paymentDraft)}}
            : null
        ),
      order: s.order,
      lastOrder: s.lastOrder,
      tracked: s.tracked,
      trackOrder: (id, viewer) =>
        update(current => ({tracked: {...current.tracked, [id]: viewer}})),
      searchReturn: s.searchReturn,
      announce: title => {
        if (getSnapshot().announcement !== title)
          update({
            announcement: title
          });
      },
      setDelivery: patch =>
        update(p => {
          const checkoutErrors = p.checkoutErrors;
          const deliveryErrors = Object.fromEntries(
            Object.entries(checkoutErrors?.delivery || {}).filter(
              ([key]) => !Object.hasOwn(patch, key)
            )
          );
          return {
            delivery: {...p.delivery, ...patch},
            checkoutErrors: checkoutErrors && {...checkoutErrors, delivery: deliveryErrors},
            order: null
          };
        }),
      reorder: (order, mode = 'replace') =>
        update(current => {
          const bag = vfReorderBag(order.lines, current.bag, mode);
          return {
            order: null,
            paymentDraft: {method: null, last4: '', ref: '', receiptAmount: null},
            cardAddition: null,
            bag,
            delivery:
              mode === 'add' && current.bag.length
                ? current.delivery
                : {
                    ...order.delivery,
                    date: '',
                    slot: null
                  }
          };
        }),
      complete: session.completeOrder,
      // listName names the list the line was added from (e.g. 'saved') for analytics.
      add: (line, date, listName) =>
        update(p => {
          track?.event('add_to_cart', {
            items: [
              {
                // Analytics and the studio's reports know a product by its code.
                item_id: vfLineToken(line) || line.id,
                price: line.unit,
                quantity: line.qty,
                ...(listName ? {item_list_name: listName} : {})
              }
            ]
          });
          return {
            order: null,
            ...(date && date !== p.delivery.date
              ? {delivery: {...p.delivery, date, slot: null}}
              : {}),
            bag: vfAddBagLine(p.bag, line)
          };
        }),
      setQty: (id, q) =>
        update(p => ({
          order: null,
          bag: vfSetBagLineQuantity(p.bag, id, q)
        })),
      // The message for a line's handwritten card.
      setCard: (id, card) =>
        update(p => ({
          order: null,
          bag: p.bag.map(x =>
            x.id === id
              ? {
                  ...x,
                  card
                }
              : x
          )
        })),
      cardAddition: s.cardAddition,
      addCard: id =>
        update(current => {
          const added = vfAddCard(current.bag, id);
          return added ? {order: null, bag: added.lines, cardAddition: added.cardAddition} : null;
        }),
      undoCard: () =>
        update(current => ({
          order: null,
          bag: vfUndoCardAddition(current.bag, current.cardAddition),
          cardAddition: null
        })),
      remove: id =>
        update(p => {
          const line = p.bag.find(x => x.id === id);
          if (line)
            track?.event('remove_from_cart', {
              items: vfLineItems([line]),
              value: line.unit * line.qty
            });
          return {
            order: null,
            bag: p.bag.filter(x => x.id !== id)
          };
        }),
      // Undo restores the captured configuration and its original position, without repricing it.
      restoreLine: (line, index) =>
        update(p => {
          const bag = vfRestoreBagLine(p.bag, line, index);
          if (bag === p.bag) return null;
          track?.event('add_to_cart', {
            items: vfLineItems([line]),
            value: line.unit * line.qty
          });
          return {
            order: null,
            bag
          };
        }),
      reset: () =>
        update({
          order: null,
          paymentDraft: {method: null, last4: '', ref: '', receiptAmount: null},
          cardAddition: null,
          bag: VF_BAG0,
          priceChanges: {}
        }),
      clear: () =>
        update({
          paymentDraft: {method: null, last4: '', ref: '', receiptAmount: null},
          cardAddition: null,
          bag: [],
          priceChanges: {}
        }),
      toggleSave: savedSync.toggle,
      setSaved: savedSync.setSaved
    },
    // replace: refine the current page (e.g. shop filters) without adding a history entry.
    go: (r, replace) => navigate(r, !!replace),
    // React Aria links: in-site URLs switch the view in place; anything else loads normally.
    routerNavigate: href => {
      const url = new URL(href, location.href);
      if (!vfInApp(url) || url.hash) return location.assign(url.href);
      navigate(vfReadRoute(url.href, props.localeSettings));
    }
  };
}
