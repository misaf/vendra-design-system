// Page behavior. Edit here, then run npm run build.
import React from 'react';
import {vfToggleSavedId} from '../../customer/saved-items.js';
import {ToastQueue} from '../../../design-system/components/ToastRegion/ToastRegion.jsx';
import {vfCopy, vfProductHead} from './copy.js';
import {
  VF_ADDONS,
  VF_SIZES,
  vfProduct,
  vfProductBadge,
  vfProductImage,
  vfProductImages,
  vfProductSub
} from '../catalog.js';
import {vfRecentlyViewed, vfRememberViewed} from '../recently-viewed.js';
import {vfTokenText} from '../catalog.js';
import {vfProductQuote} from './quote.js';
import {vfSeparator} from '../../pricing/formatting.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {vfPageRoute, vfRouteUrl} from '../../shell/routing.js';
import {vfFeatures, vfCopyLanguage, vfLocalize} from '../../store/store-config.js';
import {VF_CATEGORY_COPY, VF_CATEGORY_ITEM} from '../categories.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {useListImpressions, vfSelectItem} from '../../../platform/browser/list-tracking.js';
import {useStorefrontAnalytics} from '../../session/useStorefrontAnalytics.js';

// A shared counter quote supplies validated choices through the product route.
function useProductSelection({product, lang, store, go}, route) {
  const [, refreshPreview] = React.useReducer(version => version + 1, 0);
  const selection = {size: route.size, addons: route.addons || [], qty: route.qty || 1};

  function select(patch) {
    const {line} = vfProductQuote(product, {...selection, ...patch}, store?.cart?.lines || []);
    const {size, addons, qty} = line;
    const next = {
      ...route,
      lang,
      view: 'product',
      id: product.id,
      cat: product.cat,
      size,
      addons,
      qty
    };
    if (go) {
      go(next, true);
      return;
    }

    // A standalone preview preserves its other parameters (?page=product, ?tenant=…).
    const query = new URLSearchParams(location.search);
    const canonical = new URL(vfRouteUrl(next), location.href);
    for (const key of ['size', 'addons', 'qty']) {
      if (canonical.searchParams.has(key)) query.set(key, canonical.searchParams.get(key));
      else query.delete(key);
    }
    const search = query.toString();
    history.replaceState(history.state, '', canonical.pathname + (search ? '?' + search : ''));
    refreshPreview();
  }

  return {selection, select};
}

function useProductSavedItems(store) {
  const [localIds, setLocalIds] = React.useState([]);
  return {
    ids: store ? store.saved : localIds,
    toggle(id) {
      if (store) store.toggleSave(id);
      else setLocalIds(ids => vfToggleSavedId(ids, id));
    }
  };
}

export function useProduct(props) {
  const track = useStorefrontAnalytics();
  const {product, details, store} = props;
  const route = vfPageRoute(props);
  const routeKey = JSON.stringify([product.id, route.size, route.addons, route.qty]);
  const {selection, select} = useProductSelection(props, route);
  const savedItems = useProductSavedItems(store);
  const [confirmation, setConfirmation] = React.useState(null);
  if (confirmation && confirmation.routeKey !== routeKey) setConfirmation(null);

  const [toasts] = React.useState(() => new ToastQueue({maxVisibleToasts: 1}));
  React.useEffect(() => () => toasts.clear(), [routeKey, toasts]);

  const shell = vfShellNavigation(props, 'product');
  const head = vfProductHead(
    product,
    shell.lang,
    details.description?.paragraphs[0] ?? '',
    shell.localeSettings
  );
  const vfAnnouncement = useStorefrontPage(props, 'product', head);

  const viewedId = React.useRef(null);
  React.useEffect(() => {
    if (viewedId.current === product.id) return;
    viewedId.current = product.id;
    vfRememberViewed(product.id);
    track?.event('view_item', {
      items: [track.item(product)],
      value: product.price
    });
  }, [product, track]);

  const recent = vfRecentlyViewed()
    .filter(id => id !== product.id)
    .slice(0, 4)
    .map(vfProduct);
  useListImpressions(track, 'recent', recent);

  const view = vals(props, {
    shell: {...shell, vfAnnouncement},
    date: route.date,
    savedItems,
    selection,
    select,
    recent,
    track,
    added: confirmation?.routeKey === routeKey ? confirmation.line : null,
    setAdded: line => setConfirmation(line ? {routeKey, line} : null),
    toasts
  });
  /** @type {import('./product-contract.ts').ProductModel} */
  const model = {
    product: {
      id: product.id,
      name: view.details.name,
      images: view.productImages,
      price: view.details.price,
      stock: view.stock
    },
    details: view.details,
    offer: {
      unitPrice: product.price == null ? null : {amount: product.price, currency: 'IRT'},
      inventory: {inStock: product.inStock !== false, quantity: product.quantity ?? null},
      choices: 'configured'
    },
    category: {slug: product.cat, label: view.t.cat}
  };
  /** @type {import('./product-contract.ts').PurchaseControls} */
  const purchase = {
    summary: {label: view.selectionTotalLabel, total: view.totalLabel, hint: view.totalHint},
    quantity: {value: view.qty, max: view.qtyMax, labels: view.qtyLabels, onChange: view.setQty},
    save: {label: view.t.saveDesign, active: view.fav, onClick: view.toggleSave},
    add: {label: view.addLabel, disabled: view.unavailable, onClick: view.add}
  };
  return {
    ...view,
    model,
    purchase,
    configuration: {
      showSizes: view.hasSizes,
      sizes: view.sizes,
      size: view.size,
      onSizeChange: view.setSize,
      showAddons: !!view.addons.length,
      addons: view.addons,
      labels: {size: view.t.size, extras: view.t.extras}
    },
    care: {
      deliveryText: view.t.ship,
      inquiry: {href: view.waHref, label: view.t.askWa},
      items: view.faq
    },
    confirmation: {
      open: view.addedOpen,
      onClose: view.closeAdded,
      lines: view.addedLines,
      sums: view.addedSums,
      onCheckout: view.checkout
    }
  };
}

function vals(
  {lang, product, details, store, go},
  {shell: S, date, savedItems, selection, select, recent, track, added, setAdded, toasts}
) {
  const fa = lang === 'fa';
  const L = vfCopyLanguage(S.lang, S.localeSettings);
  const {m} = S;
  const C = vfCopy(S);
  const base = product.price;
  const availableAddons = VF_ADDONS.filter(addon => !(product.noAddons || []).includes(addon.id));
  const hasSizes = !!product.sizes;
  const {line, remaining, total} = vfProductQuote(product, selection, store?.cart?.lines || []);
  const {qty: quantity} = line;
  const size = VF_SIZES.find(item => item.id === line.size);
  const care =
    product.care?.[S.lang] || (S.dir === 'rtl' && !fa ? C.careT : product.care?.[L]) || C.careT;
  const showToast = content => {
    toasts.clear();
    toasts.add(content, {timeout: 10_000});
  };
  return {
    ...S,
    t: {
      ...S.t,
      ...C,
      // Products have no names: the code is the title and the category says what it is.
      name: product.id,
      sub: vfProductSub(product, S.lang),
      badge: vfProductBadge(product, L) || C.labels.vendraFlowers,
      cat: vfLocalize(VF_CATEGORY_COPY, S.lang, S.localeSettings)[product.cat],
      careT: care,
      ship:
        product.same && vfFeatures().sameDay ? C.ship : C.labels.chooseYourDeliveryWindowAtCheckout
    },
    hasSizes,
    // WhatsApp questions quote the code, here and in the menu's WhatsApp button.
    waHref: S.waWith(
      C.waAsk
        .replace(
          '{kind}',
          fa ? VF_CATEGORY_ITEM.fa[product.cat] : VF_CATEGORY_ITEM.en[product.cat].toLowerCase()
        )
        .replace('{code}', product.id)
    ),
    copyCode: () => {
      const done = ok =>
        showToast({
          title: ok ? C.codeCopied.replace('{code}', vfTokenText(product.id)) : C.copyFailed
        });
      // Without clipboard access, select the code and try the older copy command; the code stays selected either way.
      const fallback = () => {
        const codeElement = document.getElementById('vf-product-code');
        let ok = false;
        if (codeElement) {
          const range = document.createRange();
          range.selectNodeContents(codeElement);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          try {
            ok = document.execCommand('copy');
          } catch {}
        }
        done(ok);
      };
      try {
        navigator.clipboard.writeText(product.id).then(() => done(true), fallback);
      } catch {
        fallback();
      }
    },
    // Saved products are shared with the Saved page and the account's Saved tab.
    fav: savedItems.ids.includes(product.id),
    // Saving confirms with a toast that links to the saved list.
    toggleSave: () => {
      const saving = !savedItems.ids.includes(product.id);
      savedItems.toggle(product.id);
      showToast({
        title: saving ? C.savedTitle : C.unsavedTitle,
        action: saving ? {label: C.viewSaved, href: S.href.saved} : undefined
      });
    },
    recentLabel: C.recentA + ' ' + C.recentB,
    productId: product.id,
    hasRecent: recent.length > 0,
    available: product.inStock !== false,
    stock: product.stock,
    // No more than the shop has left (nine at most, as before).
    qtyMax: Math.max(1, Math.min(9, remaining)),
    unavailable: product.inStock === false || remaining === 0,
    category: S.shopLink(product.cat),
    productImages: vfProductImages(product, L),
    details: {...details, price: m(base + (size?.price ?? 0))},
    unitPriceLabel: availableAddons.length ? C.priceBeforeExtras : C.priceEach,
    selectionTotalLabel: C.selectionTotal(quantity),
    totalHint: line.addons.length ? C.totalWithExtras : C.totalDelivery,
    sizes: VF_SIZES.map(item => ({
      label: item.name[L],
      desc: item.detail[L] + vfSeparator(L) + (item.price ? '+' + m(item.price) : C.labels.base),
      value: item.id
    })),
    size: line.size || VF_SIZES[0].id,
    setSize: id => select({size: id}),
    addons: availableAddons.map(addon => {
      const on = line.addons.includes(addon.id);
      return {
        label: addon.name[L] + ' · +' + m(addon.price),
        on,
        toggle: () =>
          select({
            addons: on ? line.addons.filter(x => x !== addon.id) : [...line.addons, addon.id]
          })
      };
    }),
    qty: quantity,
    setQty: q =>
      select({
        qty: q
      }),
    qtyLabels: {
      decrease: C.decrease,
      increase: C.increase,
      value: C.quantity
    },
    addLabel:
      remaining === 0 && product.inStock !== false
        ? C.stockInBag
        : product.inStock === false
          ? fa
            ? 'ناموجود'
            : 'Sold out'
          : C.add,
    totalLabel: m(total),
    add: () => {
      if (product.inStock === false || remaining === 0) return;
      store?.cart?.add(line, date);
      // A small bag panel confirms what was added and offers the next step.
      toasts.clear();
      setAdded({
        image: vfProductImage(product, L),
        name: product.id,
        meta: line[L][1] + ' · × ' + S.n(quantity),
        total: m(total)
      });
    },
    addedOpen: !!added,
    addedLines: added ? [added] : [],
    addedSums: (() => {
      if (!store?.cart?.lines || !added) return [];
      const count = store.cart.lines.reduce((n, l) => n + l.qty, 0);
      const sub = store.cart.lines.reduce((n, l) => n + l.unit * l.qty, 0);
      return [
        {
          label: C.bagSubtotal.replace('{count}', S.n(count)),
          value: m(sub),
          strong: true
        }
      ];
    })(),
    closeAdded: () => setAdded(null),
    // Navigate before dismissing the dialog, which unmounts the link's press handler.
    checkout: event => {
      if (go && event && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        go({view: 'bag', lang: S.lang});
      }
      setAdded(null);
    },
    toasts,
    recent: recent.map((p, index) => ({
      ...S.productLink(p.id),
      images: [vfProductImage(p, L)],
      name: p.id,
      sub: vfProductSub(p, S.lang),
      price: m(p.price),
      stock: p.stock,
      fav: savedItems.ids.includes(p.id),
      toggleFav: () => savedItems.toggle(p.id),
      select: vfSelectItem(track, 'recent', p, index)
    })),
    faq: [
      {
        id: 'care',
        title: C.care,
        content: care
      },
      {
        id: 'delivery',
        title: C.del,
        content: C.delT
      }
    ]
  };
}
