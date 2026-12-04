import {VF_PRODUCTS, vfFindProduct, vfProductImage, vfReady} from '../catalog/catalog.js';

// A device's display collection is independent of the current customer's search and shortlist.
export function vfDisplayProducts(state) {
  const settings = state.settings;
  const products =
    settings.displayCollection === 'selected'
      ? settings.displayIds.map(vfFindProduct).filter(Boolean)
      : VF_PRODUCTS;
  return products
    .filter(
      product =>
        settings.displayCollection !== 'category' ||
        settings.displayCategory === 'all' ||
        product.cat === settings.displayCategory
    )
    .filter(product => !settings.readyOnly || vfReady(product))
    .filter(
      product =>
        product.inStock !== false || (!settings.hideSoldOut && settings.captionMode !== 'photo')
    );
}

// Display playback is separate from the seller's full-screen quote viewer.
function vfDisplayPair(state, landscape) {
  return state.settings.displayLayout === 'pair' && landscape;
}
export function vfDisplayItems(state, index, landscape) {
  const products = vfDisplayProducts(state);
  return products.length
    ? Array.from(
        {length: vfDisplayPair(state, landscape) && products.length > 1 ? 2 : 1},
        (_, offset) => products[(index + offset) % products.length]
      )
    : [];
}
export function vfDisplayImageKey(product, lang) {
  const image = vfProductImage(product, lang);
  return JSON.stringify([product.id, image.src, image.srcSet, image.sources]);
}
// Owns the TV rotation, decoded images, and the pending replacement deadline.
export function vfCreateDisplay({getState, update}, restartPreload, landscapeSnapshot, language) {
  let lang = language;
  const ready = new Set();
  const failures = new Map();
  let waitTimer;
  let rotationTimer;
  let contextKey;
  let timerKey;
  let disposed = false;
  const itemsAt = index => vfDisplayItems(getState(), index, landscapeSnapshot());

  function mount() {
    disposed = false;
    sync();
  }

  function dispose() {
    disposed = true;
    clearInterval(rotationTimer);
    clearTimeout(waitTimer);
    contextKey = timerKey = undefined;
  }

  function commit() {
    const {pendingIndex} = getState();
    if (pendingIndex == null) return;
    const items = itemsAt(pendingIndex);
    if (!items.length || !items.every(product => ready.has(vfDisplayImageKey(product, lang))))
      return;
    clearTimeout(waitTimer);
    update({
      displayIndex: pendingIndex,
      pendingIndex: null,
      displayIssue: !!getState().failedImageKeys.length
    });
    // Give the newly decoded product its full dwell, including after manual navigation.
    timerKey = null;
    sync();
  }
  function failed(key) {
    if (disposed) return;
    ready.delete(key);
    const attempts = (failures.get(key)?.attempts || 0) + 1;
    failures.set(key, {
      attempts,
      retryAt: Date.now() + Math.min(300000, 30000 * 2 ** Math.min(attempts - 1, 4))
    });
    const failedImageKeys = [...new Set([...getState().failedImageKeys, key])];
    const pending =
      getState().pendingIndex != null &&
      itemsAt(getState().pendingIndex).some(product => vfDisplayImageKey(product, lang) === key);
    if (pending) clearTimeout(waitTimer);
    update({failedImageKeys, displayIssue: true, ...(pending ? {pendingIndex: null} : {})});
  }
  function step(delta, automatic = false) {
    const count = vfDisplayProducts(getState()).length;
    if (!count || (automatic && getState().pendingIndex != null)) return;
    clearTimeout(waitTimer);
    // A new gesture replaces a slow request. Never let one bad photo block the whole collection.
    const stride = vfDisplayPair(getState(), landscapeSnapshot()) ? 2 : 1;
    let index = null;
    for (let offset = 0; offset < count; offset++) {
      const candidate = (getState().displayIndex + delta * (stride + offset) + count * 3) % count;
      if (
        itemsAt(candidate).every(
          product => (failures.get(vfDisplayImageKey(product, lang))?.retryAt || 0) <= Date.now()
        )
      ) {
        index = candidate;
        break;
      }
    }
    if (index == null) {
      update({pendingIndex: null});
      return;
    }
    update({pendingIndex: index});
    restartPreload();
    commit();
    if (getState().pendingIndex != null)
      waitTimer = setTimeout(() => {
        if (getState().pendingIndex !== index) return;
        for (const product of itemsAt(index)) {
          const key = vfDisplayImageKey(product, lang);
          if (!ready.has(key)) failed(key);
        }
      }, 15000);
  }
  function sync() {
    if (disposed) return;
    // Cancel a pending replacement if the seller changes the pool, layout, or opens another task.
    const context = JSON.stringify([
      getState().browsing,
      getState().panel,
      getState().send?.kind,
      getState().settings.displayMode,
      getState().settings.displayLayout,
      landscapeSnapshot(),
      vfDisplayProducts(getState()).map(product => product.id)
    ]);
    if (contextKey !== context) {
      contextKey = context;
      clearTimeout(waitTimer);
      if (getState().pendingIndex != null) update({pendingIndex: null});
    }
    const playing =
      !getState().browsing &&
      getState().settings.displayMode === 'tv' &&
      !getState().panel &&
      !getState().send &&
      document.visibilityState !== 'hidden';
    const nextTimerKey = JSON.stringify([playing, getState().settings.slideSeconds]);
    if (timerKey === nextTimerKey) return;
    timerKey = nextTimerKey;
    clearInterval(rotationTimer);
    if (playing)
      rotationTimer = setInterval(() => step(1, true), getState().settings.slideSeconds * 1000);
  }

  function retry() {
    failures.clear();
    update({
      failedImageKeys: [],
      displayIssue: false
    });
    restartPreload();
  }
  function loaded(key) {
    if (disposed) return;
    ready.add(key);
    failures.delete(key);
    if (getState().failedImageKeys.includes(key)) {
      const failedImageKeys = getState().failedImageKeys.filter(value => value !== key);
      update({failedImageKeys, displayIssue: !!failedImageKeys.length});
    }
    commit();
  }

  function preloadProducts(st, lang, landscape) {
    return vfDisplayItems(
      st,
      st.pendingIndex ?? st.displayIndex + (vfDisplayPair(st, landscape) ? 2 : 1),
      landscape
    ).filter(
      product =>
        st.pendingIndex != null ||
        (failures.get(vfDisplayImageKey(product, lang))?.retryAt || 0) <= Date.now()
    );
  }

  return {
    mount,
    dispose,
    sync,
    step,
    preloadProducts,
    retry,
    loaded,
    failed,
    setLanguage(value) {
      lang = value;
    }
  };
}
