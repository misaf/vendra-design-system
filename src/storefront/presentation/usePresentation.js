import {vfLocalize} from '../store/store-config.js';
// Page behavior. Edit here, then run npm run build.
// The counter presentation: a seller at the shop shows a walk-in customer the designs large, finds
// one by its code, a flower, a kind or the QR code on its tag, opens it full screen, builds a
// shortlist to compare and an order to hand over, and passes either to the customer's phone as a
// QR code. Unattended, it can play the designs as a slideshow.
import React from 'react';
import {VF_NAV} from '../../platform/browser/page-focus.js';
import {vfCopy} from './copy.js';
import {vfCreateCamera} from './camera-scanner.js';
import {
  vfCreateDisplay,
  vfDisplayImageKey,
  vfDisplayItems,
  vfDisplayProducts
} from './display-rotation.js';
import {
  VF_CUSTOMER,
  vfCreateBrowsingViewer,
  vfCustomerKept,
  vfShownProducts,
  vfViewerClosed,
  vfViewerProducts
} from './browsing-viewer.js';
import {
  VF_COLLECTION_NAME_LIMIT,
  VF_MAX_COLLECTIONS,
  VF_SETUP_TEXT_LIMIT,
  vfImportSetup,
  vfNormalizeSettings,
  vfParseCollections,
  vfParseSettings,
  vfPortableSettings,
  vfSerializeSetup,
  vfSetupLink,
  vfSharedSetup
} from './presentation-settings.js';
import {ToastQueue} from '../../design-system/components/ToastRegion/ToastRegion.jsx';
import {
  VF_ADDONS,
  VF_PRODUCTS,
  VF_SAVED_IDS_PATTERN,
  VF_SIZES,
  vfFindProduct,
  vfProductImage,
  vfProductImages,
  vfReady,
  vfSearchProducts
} from '../catalog/catalog.js';
import {VF_LINES_PATTERN, vfBagLine, vfLinesParam} from '../cart/cart-lines.js';
import {vfShellNavigation} from '../shell/navigation.js';
import {vfSeparator} from '../pricing/formatting.js';
import {vfReadRoute, vfRouteUrl} from '../shell/routing.js';
import {VF_CATEGORY_COPY} from '../catalog/categories.js';
import {usePageLogic} from '../shell/page-state.js';
import {vfLocation, vfStoredValue} from '../../platform/browser/environment.js';
import {useStorefrontPage} from '../shell/page-lifecycle.js';
import {useStorefrontApi} from '../session/useStorefrontApi.js';
import {useStorefrontAnalytics} from '../session/useStorefrontAnalytics.js';

const VF_PRESENTATION_KEY = 'vf-presentation';
const VF_COLLECTIONS_KEY = 'vf-presentation-collections';

function vfReadSettings() {
  return vfParseSettings(vfStoredValue(VF_PRESENTATION_KEY), VF_PRODUCTS);
}

function vfReadCollections() {
  return vfParseCollections(vfStoredValue(VF_COLLECTIONS_KEY), VF_PRODUCTS);
}

function vfStoreCollections(collections) {
  try {
    localStorage.setItem(VF_COLLECTIONS_KEY, JSON.stringify(collections));
  } catch {}
}
function vfSaveSettings(settings) {
  try {
    localStorage.setItem(VF_PRESENTATION_KEY, JSON.stringify(settings));
  } catch {}
}

// A search is reported once the typing settles, as on the search page.
const VF_SEARCH_SETTLE_MS = 1000;
// How often an open presentation asks the API what is in stock.
const VF_STOCK_MS = 120_000;

function subscribeConnection(onChange) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

function onlineSnapshot() {
  return navigator.onLine !== false;
}

function serverOnlineSnapshot() {
  return true;
}

function subscribeFullscreen(onChange) {
  document.addEventListener('fullscreenchange', onChange);
  return () => document.removeEventListener('fullscreenchange', onChange);
}

function fullscreenSnapshot() {
  if (!document.fullscreenEnabled) return 'unsupported';
  return document.fullscreenElement ? 'active' : 'windowed';
}

function serverFullscreenSnapshot() {
  return 'unsupported';
}

function setFullscreen(on) {
  const request = on
    ? document.documentElement.requestFullscreen()
    : document.fullscreenElement
      ? document.exitFullscreen()
      : null;
  if (request) request.catch(() => {});
}

// Holds the screen awake while the setting is on and the page is visible (the browser lets go of
// the lock whenever the page is hidden, so it is asked for again on return). One request at a time;
// a lock granted after the setting went off or the page went away is let go at once.
function useScreenWakeLock(mounted, enabled) {
  const [wakeStatus, setWakeStatus] = React.useState('unsupported');
  const canWake = mounted && 'wakeLock' in navigator;

  React.useEffect(() => {
    if (!canWake) return;
    if (!enabled) {
      setWakeStatus('inactive');
      return;
    }

    let active = true;
    let pending = false;
    /** @type {WakeLockSentinel | null} */
    let lock = null;
    const visible = () => document.visibilityState === 'visible';
    const release = () => {
      const current = lock;
      lock = null;
      current?.release().catch(() => {});
    };

    async function sync() {
      if (!visible()) {
        release();
        setWakeStatus('inactive');
        return;
      }
      if (lock || pending) return;

      pending = true;
      setWakeStatus('requesting');
      try {
        const granted = await navigator.wakeLock.request('screen');
        // A request can resolve after cleanup or after the tab is hidden.
        if (!active || !visible()) {
          granted.release().catch(() => {});
          return;
        }
        lock = granted;
        granted.addEventListener('release', () => {
          if (lock !== granted) return;
          lock = null;
          setWakeStatus('inactive');
        });
        setWakeStatus('active');
      } catch {
        // Retry only when visibility changes or the setting is re-enabled.
        if (active && visible()) setWakeStatus('denied');
      } finally {
        pending = false;
      }
    }

    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', sync);
      release();
    };
  }, [canWake, enabled]);

  return {canWake, wakeStatus};
}

// Asks the API what is in stock and marks the catalog's products, so a design that sells out
// during the day leaves the presentation (with "Hide sold-out designs") or shows as sold out. The
// design on screen stays on screen as the list around it changes; if it left the list, the
// full-screen view closes.
function applyPresentationStock(state, update, stock) {
  const {open} = state;
  const onScreen = open == null ? null : vfViewerProducts(state)[open];
  VF_PRODUCTS.forEach(product => {
    if (stock[product.id]) product.inStock = stock[product.id].inStock;
  });
  const index = onScreen ? vfViewerProducts(state).indexOf(onScreen) : -1;
  if (onScreen) update(index >= 0 ? {open: index} : vfViewerClosed());
}

function usePresentationStock({getState, update}) {
  const getApi = useStorefrontApi();
  const [status, setStatus] = React.useState({updatedAt: 0, issue: false});
  React.useEffect(() => {
    let latestRequest = 0;
    const refresh = async () => {
      const request = ++latestRequest;
      try {
        const stock = await getApi()?.loadStock();
        if (request === latestRequest && stock) {
          applyPresentationStock(getState(), update, stock);
          setStatus({updatedAt: Date.now(), issue: false});
        }
      } catch {
        if (request === latestRequest) setStatus(current => ({...current, issue: true}));
      }
    };
    const onReconnect = () => {
      if (onlineSnapshot() && getApi()?.live) refresh();
    };
    let timer;
    if (getApi()?.live) {
      refresh();
      timer = setInterval(refresh, VF_STOCK_MS);
    }
    window.addEventListener('online', onReconnect);
    return () => {
      latestRequest++;
      clearInterval(timer);
      window.removeEventListener('online', onReconnect);
    };
  }, [getApi, getState, update]);
  return status;
}

// A tag contains either the product page address or the design code.
function vfScannedProduct(text) {
  try {
    const route = vfReadRoute(new URL(text).href);
    if (route.view === 'product') return vfFindProduct(route.id);
  } catch {}
  return vfFindProduct(text.trim());
}

const VF_DISPLAY_LANDSCAPE = '(min-width: 768px) and (min-aspect-ratio: 4/3)';
const displayLandscapeSnapshot = () => window.matchMedia(VF_DISPLAY_LANDSCAPE).matches;
const serverDisplayLandscapeSnapshot = () => false;

export function usePresentation(props) {
  const track = useStorefrontAnalytics();
  const [browserReady, setBrowserReady] = React.useState(false);
  const [setupDone, setSetupDone] = React.useState(false);
  const [scanError, setScanError] = React.useState('');
  const [calm, setCalm] = React.useState(false);
  const [slideshowRunning, setSlideshowRunning] = React.useState(false);
  const [preloadVersion, setPreloadVersion] = React.useState(0);
  const [collections, setCollections] = React.useState(
    /** @type {ReturnType<typeof vfReadCollections>} */ ([])
  );
  const [activeCollection, setActiveCollection] = React.useState('');
  const restartPreload = React.useCallback(() => setPreloadVersion(version => version + 1), []);
  const page = usePageLogic(props, page => {
    page.state = {
      q: '',
      cat: 'all',
      browsing: false,
      displayIndex: 0,
      pendingIndex: null,
      displayIssue: false,
      failedImageKeys: [],
      settings: vfReadSettings(),
      source: 'shown',
      only: '',
      open: null,
      pick: {size: VF_SIZES[0].id, addons: []},
      // The size and extras choices stay folded away, so the photo keeps the screen.
      optionsOpen: false,
      shortlist: [],
      order: [],
      // A dialog over the page: settings, unlock, shortlist, order or scan.
      panel: null,
      // What the send dialog hands over: {kind: 'product' | 'shortlist' | 'order', id}.
      send: null
    };
    page.stateAccess = {
      getState: () => page.state,
      update: patch => page.setState(patch),
      getLanguage: () => page.props.lang
    };
    page.display = vfCreateDisplay(page.stateAccess, restartPreload, displayLandscapeSnapshot);
    page.camera = vfCreateCamera({
      isScanning: () => page.state.panel === 'scan',
      showProduct: only => page.setState({panel: null, source: 'only', only, open: 0}),
      findProduct: vfScannedProduct,
      setScanError
    });
    page.browsingViewer = vfCreateBrowsingViewer(page.stateAccess, setCalm, setSlideshowRunning);
    page.toasts = new ToastQueue({maxVisibleToasts: 1});
  });
  const vfAnnouncement = useStorefrontPage(props, 'presentation');
  const [justAdded, setJustAdded] = React.useState('');
  const addedTimer = React.useRef(
    /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined)
  );
  React.useEffect(() => () => clearTimeout(addedTimer.current), []);
  const setOrderFeedback = lineId => {
    clearTimeout(addedTimer.current);
    setJustAdded(lineId);
    if (lineId) addedTimer.current = setTimeout(() => setJustAdded(''), 2000);
  };
  const searchTimer = React.useRef(
    /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined)
  );
  React.useEffect(() => () => clearTimeout(searchTimer.current), []);
  const reportSearch = text => {
    clearTimeout(searchTimer.current);
    if (!text.trim()) return;
    searchTimer.current = setTimeout(() => {
      track?.event('search', {
        search_term: text,
        results: vfShownProducts(page.state).length
      });
    }, VF_SEARCH_SETTLE_MS);
  };
  React.useEffect(
    function mountPresentation() {
      // What this browser can do (wake lock, clipboard, QR scanning) and its own address are read
      // from here on: the build's prerender knows neither, and hydration renders as it did.
      setBrowserReady(true);
      setCollections(vfReadCollections());
      setSetupDone(!!vfStoredValue('vf-display-setup-done'));
      page.setState({settings: vfReadSettings()});
      const onReconnect = () => {
        if (!onlineSnapshot()) return;
        restartPreload();
      };
      window.addEventListener('online', onReconnect);
      const onVisibility = () => {
        page.display.sync();
      };
      // "/" jumps to the search, unless the seller is typing or a dialog is open.
      const onKey = event => {
        const target = /** @type {HTMLElement} */ (event.target);
        if (event.defaultPrevented) return;
        if (page.state.settings.displayMode === 'tv' && page.state.panel) {
          if (event.key === 'Enter' && target.matches('input[type=checkbox], input[type=radio]')) {
            event.preventDefault();
            target.click();
            return;
          }

          if (['Escape', 'BrowserBack', 'GoBack'].includes(event.key)) {
            event.preventDefault();
            page.setState({panel: 'tools' === page.state.panel ? null : 'tools'});
            return;
          }
          const dialog = target.closest('[role=dialog]');
          const composite = target.closest(
            'select, [role=listbox], [role=option], [role=combobox], [role=spinbutton], [role=tablist]'
          );
          if (
            target.matches('input:not([type=checkbox]):not([type=radio]), textarea') &&
            ['ArrowLeft', 'ArrowRight'].includes(event.key)
          )
            return;
          if (
            dialog &&
            !composite &&
            ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(event.key)
          ) {
            const controls = Array.from(
              dialog.querySelectorAll(
                'button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), summary, [tabindex="0"]'
              )
            ).filter(
              element =>
                element.getClientRects().length && element.getAttribute('aria-hidden') !== 'true'
            );
            if (controls.length) {
              event.preventDefault();
              const index = controls.indexOf(target);
              const next =
                index < 0
                  ? ['ArrowDown', 'ArrowRight'].includes(event.key)
                    ? 0
                    : controls.length - 1
                  : (index +
                      (['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : -1) +
                      controls.length) %
                    controls.length;
              /** @type {HTMLElement} */ (controls[next]).focus();
            }
            return;
          }
        }

        if (
          !page.state.browsing &&
          !page.state.panel &&
          !page.state.send &&
          !target.closest('input, textarea, select')
        ) {
          // A TV remote can open the seller drawer before anything on the page has focus.
          if (event.key === 'Enter' && !target.closest('button, a')) {
            event.preventDefault();
            page.setState({panel: 'tools'});
            return;
          }
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            const next = (event.key === 'ArrowRight') !== (page.props.lang === 'fa');
            page.display.step(next ? 1 : -1);
            return;
          }
        }
        if (event.key !== '/') return;
        if (target.closest('input, textarea, select, [role=dialog]')) return;
        event.preventDefault();
        page.setState({browsing: true, panel: null}, () =>
          document.getElementById('vf-presentation-q')?.focus()
        );
      };
      document.addEventListener('visibilitychange', onVisibility);
      document.addEventListener('keydown', onKey);
      page.browsingViewer.mount();
      page.display.mount();
      return () => {
        window.removeEventListener('online', onReconnect);
        page.browsingViewer.dispose();
        page.display.dispose();
        document.removeEventListener('visibilitychange', onVisibility);
        document.removeEventListener('keydown', onKey);
        page.toasts.clear();
      };
    },
    [page, restartPreload]
  );
  const stock = usePresentationStock(page.stateAccess);
  React.useEffect(function syncPresentation() {
    page.display.sync();
  });
  const [collectionName, setCollectionName] = React.useState('');
  const [collectionQuery, setCollectionQuery] = React.useState('');
  const [setupFullscreen, setSetupFullscreen] = React.useState(false);
  const online = React.useSyncExternalStore(
    subscribeConnection,
    onlineSnapshot,
    serverOnlineSnapshot
  );
  const fullscreen = React.useSyncExternalStore(
    subscribeFullscreen,
    fullscreenSnapshot,
    serverFullscreenSnapshot
  );
  const subscribeDisplayLandscape = React.useCallback(
    onChange => {
      const media = window.matchMedia(VF_DISPLAY_LANDSCAPE);
      const onMedia = () => {
        page.display.sync();
        onChange();
      };
      media.addEventListener('change', onMedia);
      return () => media.removeEventListener('change', onMedia);
    },
    [page]
  );
  const displayLandscape = React.useSyncExternalStore(
    subscribeDisplayLandscape,
    displayLandscapeSnapshot,
    serverDisplayLandscapeSnapshot
  );
  const wakeLock = useScreenWakeLock(browserReady, page.state.settings.keepAwake);
  const [transfer, setTransfer] = React.useState(() => ({
    text: vfSharedSetup(typeof location === 'undefined' ? '' : location.href),
    error: false
  }));
  return vals(page, {
    vfAnnouncement,
    calm,
    slideshowRunning,
    browserReady,
    setupDone,
    setSetupDone,
    scanError,
    setScanError,
    preloadVersion,
    displayLandscape,
    justAdded,
    setOrderFeedback,
    reportSearch,
    online,
    fullscreen,
    stock,
    wakeLock,
    collections,
    setCollections,
    activeCollection,
    setActiveCollection,
    collectionName,
    setCollectionName,
    collectionQuery,
    setCollectionQuery,
    setupFullscreen,
    setSetupFullscreen,
    transfer,
    setTransfer
  });
}

function vals(
  page,
  {
    vfAnnouncement,
    calm,
    slideshowRunning,
    browserReady,
    setupDone,
    setSetupDone,
    scanError,
    setScanError,
    preloadVersion,
    displayLandscape,
    justAdded,
    setOrderFeedback,
    reportSearch,
    online,
    fullscreen,
    stock,
    wakeLock,
    collections,
    setCollections,
    activeCollection,
    setActiveCollection,
    collectionName,
    setCollectionName,
    collectionQuery,
    setCollectionQuery,
    setupFullscreen,
    setSetupFullscreen,
    transfer,
    setTransfer
  }
) {
  const S = vfShellNavigation(page.props, 'presentation');
  const L = S.lang;
  const C = vfCopy(S);
  const st = page.state;
  const products = vfShownProducts(st);
  const displayPool = vfDisplayProducts(st);
  const viewerProducts = vfViewerProducts(st);
  const setting = key => value => {
    const settings = {...page.state.settings, [key]: value};
    vfSaveSettings(settings);
    const collectionChanged = ['displayCollection', 'displayCategory', 'displayIds'].includes(key);
    page.setState({
      settings,
      ...vfViewerClosed(),
      ...(collectionChanged ? {displayIndex: 0, pendingIndex: null} : {})
    });
    if (key === 'slideshow') page.browsingViewer.restartIdle();
    page.display.sync();
  };
  const absolute = href => new URL(href, location.href).href;
  const inShortlist = id => st.shortlist.includes(id);
  // From the latest state, so quick taps on several stars all count.
  const toggleShortlist = id => {
    const shortlist = page.state.shortlist;
    page.setState({
      shortlist: shortlist.includes(id) ? shortlist.filter(x => x !== id) : [...shortlist, id]
    });
  };
  // The price a design comes to in the size and with the extras chosen for it on screen.
  const quote = product => vfBagLine(product, st.pick.size, st.pick.addons);
  // A design that sold out after it was ordered stays in the order, marked, so the seller can tell
  // the customer; it is left out of the total and of what is handed over (the phone would drop it).
  const lineSoldOut = line => vfFindProduct(line.productId)?.inStock === false;
  const available = st.order.filter(line => !lineSoldOut(line));
  const orderTotal = available.reduce((sum, line) => sum + line.unit * line.qty, 0);
  const setOrder = order => page.setState({order});
  // Clearing the shortlist or the order closes its dialog and can be undone, as one tap clears it. The
  // Undo toast stays until it is used, dismissed or replaced (a toast with an action never times out).
  const clearWithUndo = (patch, title) => {
    const kept = vfCustomerKept(page.state, Object.keys(patch));
    page.setState({...patch, ...vfViewerClosed(), panel: null});
    page.toasts.clear();
    page.toasts.add({
      title,
      action: {
        label: C.undo,
        onClick: () => {
          page.setState(kept);
          page.toasts.clear();
        }
      }
    });
  };
  // What the send dialog hands over, as a link for the customer's phone.
  const sendInfo = (() => {
    if (!st.send) return null;
    if (st.send.kind === 'product') {
      const product = vfFindProduct(st.send.id);
      if (!product) return null;
      return {
        title: C.sendTitle.replace('{code}', product.id),
        body: C.sendBody,
        qrLabel: C.qr.replace('{code}', product.id),
        code: product.id,
        url: absolute(
          vfRouteUrl({
            lang: L,
            view: 'product',
            id: product.id,
            cat: product.cat,
            size: st.send.size,
            addons: st.send.addons
          })
        ),
        tag: true
      };
    }
    if (st.send.kind === 'shortlist')
      return {
        title: C.shortlistTitle,
        body: C.shortlistBody,
        qrLabel: C.qr.replace('{code}', C.shortlist),
        code: '',
        url: absolute(vfRouteUrl({lang: L, view: 'saved', ids: st.shortlist.join(',')})),
        // Longer than a link may carry, the customer's phone would open an empty list.
        tooLong: !VF_SAVED_IDS_PATTERN.test(st.shortlist.join(',')),
        tooLongBody: C.shortlistTooLong
      };
    return {
      title: C.orderTitle,
      body: C.handOverBody,
      qrLabel: C.qr.replace('{code}', C.order),
      code: '',
      url: absolute(vfRouteUrl({lang: L, view: 'bag', lines: vfLinesParam(available)})),
      tooLong: !VF_LINES_PATTERN.test(vfLinesParam(available)),
      tooLongBody: C.orderTooLong
    };
  })();
  const kinds = ['all', ...new Set(VF_PRODUCTS.map(product => product.cat))];
  // Only the photo, the code and the price: the presentation shows designs, not their details.
  const card = product => ({
    id: product.id,
    code: product.id,
    price: S.m(product.price),
    image: vfProductImage(product, L),
    imageKey: vfDisplayImageKey(product, L),
    unavailableImage: st.failedImageKeys.includes(vfDisplayImageKey(product, L)),
    ready: vfReady(product),
    soldOut: product.inStock === false
  });
  return {
    ...S,
    vfAnnouncement,
    t: {...S.t, ...C},
    toasts: page.toasts,
    setupDone,
    isSetup: st.panel === 'setup',
    openSetup: () => page.setState({panel: st.settings.pin ? 'unlock' : 'setup'}),
    setupFullscreen,
    setSetupFullscreen,
    startDisplay: () => {
      if (!vfDisplayProducts(page.state).length) return;
      if (setupFullscreen && document.fullscreenEnabled) setFullscreen(true);
      try {
        localStorage.setItem('vf-display-setup-done', '1');
      } catch {}
      setSetupDone(true);
      page.setState({panel: null, browsing: false});
    },
    canStartDisplay: !!displayPool.length,
    ...wakeLock,
    collectionName,
    setCollectionName: value => setCollectionName(value.slice(0, VF_COLLECTION_NAME_LIMIT)),
    savedCollections: collections.map(item => ({value: item.name, label: item.name})),
    activeCollection,
    loadCollection: name => {
      const saved = collections.find(item => item.name === name);
      if (!saved) return;
      const settings = {
        ...vfNormalizeSettings(saved.settings, VF_PRODUCTS),
        pin: page.state.settings.pin
      };
      vfSaveSettings(settings);
      setCollectionName(name);
      setActiveCollection(name);
      page.setState({
        settings,
        displayIndex: 0,
        pendingIndex: null
      });
    },
    canSaveCollection:
      !!collectionName.trim() &&
      !!displayPool.length &&
      (collections.length < VF_MAX_COLLECTIONS ||
        collections.some(item => item.name === collectionName.trim())),
    saveCollection: () => {
      const name = collectionName.trim();
      if (!name || !vfDisplayProducts(page.state).length) return;
      if (collections.length >= VF_MAX_COLLECTIONS && !collections.some(item => item.name === name))
        return;
      const next = [
        ...collections.filter(item => item.name !== name),
        {name, settings: vfPortableSettings(page.state.settings, VF_PRODUCTS)}
      ];
      vfStoreCollections(next);
      setCollections(next);
      setActiveCollection(name);
    },
    deleteCollection: () => {
      const next = collections.filter(item => item.name !== activeCollection);
      vfStoreCollections(next);
      setCollections(next);
      setCollectionName('');
      setActiveCollection('');
    },
    collectionQuery,
    setCollectionQuery,
    selectedCount: st.settings.displayIds.length,
    eligibleCount: displayPool.length,
    previewProducts: displayPool.slice(0, 4).map(card),
    transferText: transfer.text,
    transferError: transfer.error,
    setTransferText: value =>
      setTransfer({text: value.slice(0, VF_SETUP_TEXT_LIMIT), error: false}),
    exportSetup: () => {
      const text = vfSerializeSetup(page.state.settings, VF_PRODUCTS);
      setTransfer(current => ({...current, text}));
    },
    setupLink: vfSetupLink(
      browserReady ? location.href : 'http://localhost' + vfLocation().pathname,
      L,
      st.settings,
      VF_PRODUCTS
    ),
    importSetup: () => {
      const settings = vfImportSetup(transfer.text, page.state.settings.pin, VF_PRODUCTS);
      if (!settings) {
        setTransfer(current => ({...current, error: true}));
        return;
      }
      vfSaveSettings(settings);
      page.setState({settings, displayIndex: 0, pendingIndex: null});
      setTransfer(current => ({...current, error: false}));
      try {
        const url = new URL(location.href);
        url.searchParams.delete('display');
        history.replaceState(history.state, '', url.href);
      } catch {
        setTransfer(current => ({...current, error: true}));
      }
    },
    offlinePhotos: displayPool.flatMap(product => [
      vfProductImage(product, L),
      ...vfProductImages(product, L)
    ]),
    display: !st.browsing,
    displayMode: st.settings.displayMode,
    displayProduct: displayPool.length
      ? card(displayPool[st.displayIndex % displayPool.length])
      : null,
    displayCollection: st.settings.displayCollection,
    displayCategory: st.settings.displayCategory,
    setDisplayCollection: setting('displayCollection'),
    setDisplayCategory: setting('displayCategory'),
    displayCategories: kinds.map(id => ({
      value: id,
      label: vfLocalize(VF_CATEGORY_COPY, L, S.localeSettings)[id]
    })),
    collectionProducts: (collectionQuery.trim()
      ? vfSearchProducts(collectionQuery)
      : VF_PRODUCTS
    ).map(product => ({
      ...card(product),
      selected: st.settings.displayIds.includes(product.id),
      toggle: checked => {
        const ids = page.state.settings.displayIds;
        setting('displayIds')(
          checked ? [...new Set([...ids, product.id])] : ids.filter(id => id !== product.id)
        );
      }
    })),
    canUseShortlist: !!st.shortlist.length,
    useShortlist: () => {
      const settings = {
        ...page.state.settings,
        displayCollection: 'selected',
        displayIds: [...page.state.shortlist]
      };
      vfSaveSettings(settings);
      page.setState({settings, displayIndex: 0, pendingIndex: null});
    },
    captionMode: st.settings.captionMode,
    setCaptionMode: setting('captionMode'),
    displayLayout: st.settings.displayLayout,
    setDisplayLayout: setting('displayLayout'),
    displayProducts: vfDisplayItems(st, st.displayIndex, displayLandscape).map(card),
    preloadProducts: page.display.preloadProducts(st, page.props.lang, displayLandscape).map(card),
    preloadVersion,
    online,
    displayIssue: st.displayIssue,
    stockIssue: stock.issue,
    stockUpdated: stock.updatedAt
      ? new Intl.DateTimeFormat(L, {hour: '2-digit', minute: '2-digit'}).format(
          new Date(stock.updatedAt)
        )
      : '',
    retryDisplay: page.display.retry,
    displayLoaded: page.display.loaded,
    displayFailed: page.display.failed,
    slideSeconds: st.settings.slideSeconds,
    setSlideSeconds: value => setting('slideSeconds')(Number(value)),
    previousDisplay: () => page.display.step(-1),
    nextDisplay: () => page.display.step(1, true),
    toolsOpen: st.panel === 'tools',
    openTools: () => page.setState({panel: 'tools'}),
    browse: () =>
      page.setState({browsing: true, panel: null}, () => {
        page.browsingViewer.restartIdle();
        VF_NAV.focusById('vf-presentation-q');
      }),
    resumeDisplay: () => page.setState({browsing: false, panel: null, ...vfViewerClosed()}),
    setDisplayMode: setting('displayMode'),
    q: st.q,
    setQ: value => {
      page.setState({q: value, open: null, source: 'shown'});
      reportSearch(value);
    },
    // Enter opens the design straight away when the search found exactly one.
    submitQ: () => {
      if (products.length === 1) page.setState({source: 'shown', open: 0});
    },
    kinds: kinds.map(cat => ({
      id: cat,
      label: vfLocalize(VF_CATEGORY_COPY, L, S.localeSettings)[cat],
      selected: st.cat === cat,
      pick: () => page.setState({cat, open: null, source: 'shown'})
    })),
    countLabel: C.count(products.length),
    noResults: !products.length,
    showAll: () => {
      page.setState({q: '', cat: 'all'});
      VF_NAV.focusById('vf-presentation-q');
    },
    showPrices: st.settings.showPrices,
    tiles: products.map((product, index) => ({
      ...card(product),
      // The visible caption names the button; describe its action separately.
      openDescription: C.open.replace('{code}', product.id),
      open: () => page.setState({source: 'shown', open: index}),
      starred: inShortlist(product.id),
      starLabel: (inShortlist(product.id) ? C.removeShortlist : C.addShortlist).replace(
        '{code}',
        product.id
      ),
      star: () => toggleShortlist(product.id)
    })),
    // The full-screen view: each design with its size and extras choices (for the one on screen).
    open: st.open,
    slideshowRunning,
    // The slideshow plays photos only, with the code and the price in the corner.
    calm: calm || slideshowRunning,
    setOpen: index => {
      setOrderFeedback('');
      page.setState({
        open: index,
        pick: {size: VF_SIZES[0].id, addons: []},
        optionsOpen: false
      });
    },
    closeViewer: () => page.setState(vfViewerClosed()),
    optionsOpen: st.optionsOpen,
    toggleOptions: () => page.setState({optionsOpen: !page.state.optionsOpen}),
    viewer: viewerProducts.map(product => {
      const line = quote(product);
      const addons = VF_ADDONS.filter(addon => !(product.noAddons || []).includes(addon.id));
      return {
        ...card(product),
        images: vfProductImages(product, L),
        starred: inShortlist(product.id),
        starLabel: (inShortlist(product.id) ? C.removeShortlist : C.addShortlist).replace(
          '{code}',
          product.id
        ),
        star: () => toggleShortlist(product.id),
        sizes: product.sizes
          ? VF_SIZES.map(size => ({
              id: size.id,
              label:
                vfLocalize(size.name, L, S.localeSettings) +
                vfSeparator(L) +
                vfLocalize(size.detail, L, S.localeSettings),
              selected: line.size === size.id,
              pick: () => page.setState({pick: {...page.state.pick, size: size.id}})
            }))
          : [],
        addons: addons.map(addon => ({
          id: addon.id,
          label: vfLocalize(addon.name, L, S.localeSettings),
          selected: line.addons.includes(addon.id),
          pick: () => {
            const chosen = page.state.pick.addons;
            page.setState({
              pick: {
                ...page.state.pick,
                addons: chosen.includes(addon.id)
                  ? chosen.filter(id => id !== addon.id)
                  : [...chosen, addon.id]
              }
            });
          }
        })),
        quote: S.m(line.unit),
        added: justAdded === line.id,
        addToOrder: () => {
          if (product.inStock === false) return;
          const current = page.state.order;
          const same = current.find(item => item.id === line.id);
          page.setState({
            order: same
              ? current.map(item => (item.id === line.id ? {...item, qty: item.qty + 1} : item))
              : [...current, line]
          });
          setOrderFeedback(line.id);
        },
        sendIt: () =>
          page.setState({
            send: {kind: 'product', id: product.id, size: line.size, addons: line.addons}
          })
      };
    }),
    // The send dialog.
    send: sendInfo
      ? {
          ...sendInfo,
          whatsapp:
            'https://wa.me/?text=' +
            encodeURIComponent((sendInfo.code ? sendInfo.code + '\n' : '') + sendInfo.url),
          // The clipboard is there only on a secure (https) page.
          canCopy: browserReady && !!navigator.clipboard,
          copy: () => navigator.clipboard.writeText(sendInfo.url),
          print: () => window.print()
        }
      : null,
    closeSend: () => page.setState({send: null}),
    // The shortlist, side by side.
    shortlistCount: st.shortlist.length,
    shortlistLabel: C.shortlistCount(st.shortlist.length),
    shortlist: st.shortlist
      .map(vfFindProduct)
      .filter(Boolean)
      .map((product, index) => ({
        ...card(product),
        show: () => page.setState({panel: null, source: 'shortlist', open: index}),
        remove: () => toggleShortlist(product.id)
      })),
    shortlistOpen: st.panel === 'shortlist',
    openShortlist: () => page.setState({panel: 'shortlist'}),
    clearShortlist: () => clearWithUndo({shortlist: []}, C.shortlistCleared),
    sendShortlist: () => {
      page.browsingViewer.rememberHandoff('shortlist', st.shortlist);
      page.setState({panel: null, send: {kind: 'shortlist', id: ''}});
    },
    // The order built at the counter.
    orderCount: st.order.reduce((sum, line) => sum + line.qty, 0),
    orderLabel: C.orderCount(st.order.reduce((sum, line) => sum + line.qty, 0)),
    orderLines: st.order.map(line => ({
      id: line.id,
      image: vfProductImage(vfFindProduct(line.productId), L),
      name: line.token,
      meta: lineSoldOut(line)
        ? C.soldOut + vfSeparator(L) + vfLocalize(line, L, S.localeSettings)[1]
        : vfLocalize(line, L, S.localeSettings)[1],
      price: S.m(line.unit * line.qty),
      quantity: line.qty,
      setQuantity: qty =>
        setOrder(page.state.order.map(item => (item.id === line.id ? {...item, qty} : item))),
      remove: () => setOrder(page.state.order.filter(item => item.id !== line.id))
    })),
    orderTotal: S.m(orderTotal),
    canHandOver: !!available.length,
    orderOpen: st.panel === 'order',
    openOrder: () => page.setState({panel: 'order'}),
    clearOrder: () => clearWithUndo({order: []}, C.orderCleared),
    // "Next customer" clears what the last one left, with an Undo.
    canStartOver: !!st.shortlist.length || !!st.order.length || !!st.q.trim() || st.cat !== 'all',
    startOver: () => clearWithUndo(VF_CUSTOMER, C.startedOver),
    handOver: () => {
      page.browsingViewer.rememberHandoff('order', st.order);
      page.setState({panel: null, send: {kind: 'order', id: ''}});
    },
    closePanel: () => page.setState({panel: null}),
    // Settings, behind the PIN when one is set.
    settingsOpen: ['settings', 'setup'].includes(st.panel),
    unlockOpen: st.panel === 'unlock',
    openSettings: () => page.setState({panel: st.settings.pin ? 'unlock' : 'settings'}),
    unlockSettings: value => {
      if (value !== page.state.settings.pin) return false;
      page.setState({panel: 'settings'});
      return true;
    },
    settings: st.settings,
    setShowPrices: setting('showPrices'),
    setReadyOnly: setting('readyOnly'),
    setHideSoldOut: setting('hideSoldOut'),
    setKeepAwake: setting('keepAwake'),
    setSlideshow: setting('slideshow'),
    hasPin: !!st.settings.pin,
    savePin: setting('pin'),
    removePin: () => setting('pin')(''),
    canFullscreen: fullscreen !== 'unsupported',
    fullscreen: fullscreen === 'active',
    setFullscreen,
    // Scanning a design's tag (where the browser can read QR codes from the camera).
    canScan: browserReady && 'BarcodeDetector' in window,
    scanOpen: st.panel === 'scan',
    openScan: () => {
      setScanError('');
      page.setState({panel: 'scan'});
    },
    scanVideoRef: page.camera,
    scanMessage:
      scanError === 'unknown' ? C.scanUnknown : scanError === 'blocked' ? C.scanBlocked : ''
  };
}
