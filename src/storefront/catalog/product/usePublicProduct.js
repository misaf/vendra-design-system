import React from 'react';
import {useLiveWishlist, wishlistControl} from '../../customer/saved/live-wishlist-context.ts';
import {useRefreshLiveBagCount} from '../../cart/LiveBagCount';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {liveCatalogCopy} from '../live-copy.js';
import {vfCopy} from './copy.js';
import {useLiveRecentlyViewed} from './useLiveRecentlyViewed.js';
import {purchasableQuantity} from './product-offer.ts';
import {publicProductCopy} from './public-product-copy.ts';
import {addPublicProduct} from './public-product-purchase.ts';
import {formatCatalogMoney} from '../../pricing/catalog-money.ts';
import {formatLaravelOrderMoney} from '../../pricing/laravel-order-money.js';
import {vfLocalize} from '../../store/store-config.js';
import {VF_NAV} from '../../../platform/browser/page-focus.js';

/** @param {import('./product-contract.ts').ProductModel} model */
export function usePublicProduct(props, model) {
  const {product, offer, category} = model;
  const wishlist = useLiveWishlist();
  const refreshBagCount = useRefreshLiveBagCount();
  const S = vfShellNavigation(props, 'product');
  const vfAnnouncement = useStorefrontPage(props, 'product');
  const copy = liveCatalogCopy(S.lang, S.localeSettings);
  const C = vfCopy(S);
  const P = publicProductCopy(S.lang, S.localeSettings);
  const recent = useLiveRecentlyViewed(product.id, S.lang).map(item => ({
    ...item,
    ...S.productLink(item.id),
    ...wishlistControl(wishlist, item.laravelId)
  }));
  const maximum = purchasableQuantity(offer);
  const [selected, setSelected] = React.useState(1);
  const quantity = Math.min(selected, Math.max(1, maximum));
  const [state, setState] = React.useState(
    /** @type {import('./public-product-purchase.ts').PurchaseOutcome | null} */ (null)
  );
  const [pending, setPending] = React.useState(false);
  const [feedbackOpen, setFeedbackOpen] = React.useState(false);
  React.useEffect(() => {
    if (state?.kind === 'failed' || state?.kind === 'invalid')
      VF_NAV.focusById('vf-product-purchase-notice');
  }, [state]);
  const pendingRef = React.useRef(false);
  const generation = React.useRef(0);
  React.useEffect(() => {
    const invalidate = () => {
      generation.current++;
    };
    const clear = () => {
      invalidate();
      setState(null);
      setFeedbackOpen(false);
    };
    const visibility = () => {
      if (document.visibilityState === 'hidden') clear();
    };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', clear);
    return () => {
      invalidate();
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', clear);
    };
  }, []);
  const save = wishlistControl(wishlist, product.laravelId);
  const ordering = Boolean(props.liveOrdering && product.laravelId);
  const currentCustomer = wishlist?.state.kind === 'ready' ? wishlist.state.customerId : null;
  const knownGuest = wishlist?.state.kind === 'guest';
  // A result confirmed for a different customer must be discarded during the identity change.
  if (
    state?.kind === 'confirmed' &&
    (knownGuest || (currentCustomer !== null && state.bag.customerId !== currentCustomer))
  ) {
    setState(null);
    setFeedbackOpen(false);
  }
  const confirmed =
    state?.kind === 'confirmed' &&
    (currentCustomer === null || state.bag.customerId === currentCustomer) &&
    !knownGuest
      ? state
      : null;
  const expiresAt = confirmed?.bag.expiresAt;
  React.useEffect(() => {
    if (!expiresAt) return;
    const timer = setTimeout(
      () => {
        setState(null);
        setFeedbackOpen(false);
      },
      Math.min(2147483647, Math.max(0, Date.parse(expiresAt) - Date.now()))
    );
    return () => clearTimeout(timer);
  }, [expiresAt]);
  const money = (amount, currency) =>
    formatLaravelOrderMoney(amount, currency, S.lang, S.localeSettings);
  const estimate =
    offer.unitPrice &&
    formatCatalogMoney(
      {...offer.unitPrice, amount: offer.unitPrice.amount * quantity},
      S.lang,
      S.localeSettings
    );

  async function add() {
    if (!ordering || !maximum || pendingRef.current || !product.laravelId) return;
    const attempt = generation.current;
    pendingRef.current = true;
    setPending(true);
    setState(null);
    try {
      const result = await addPublicProduct(product.laravelId, quantity);
      if (attempt === generation.current) {
        setState(result);
        setFeedbackOpen(result.kind === 'confirmed');
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
      void refreshBagCount?.();
    }
  }

  /** @type {import('./product-contract.ts').PurchaseControls} */
  const purchase = {
    summary: confirmed
      ? {
          label: C.selectionTotal(confirmed.line.quantity),
          total: money(
            confirmed.line.unitAmount * confirmed.line.quantity,
            confirmed.bag.currencyCode
          )
        }
      : ordering && estimate
        ? {label: P.estimated, total: estimate, hint: P.estimatedHint}
        : undefined,
    quantity: ordering
      ? {
          value: confirmed?.line.quantity ?? quantity,
          max: Math.max(1, maximum, confirmed?.line.quantity ?? 0),
          labels: {value: C.quantity, decrease: C.decrease, increase: C.increase},
          disabled: pending || !maximum || !!confirmed,
          onChange: value => {
            if (Number.isSafeInteger(value))
              setSelected(Math.max(1, Math.min(value, Math.max(1, maximum))));
          }
        }
      : undefined,
    save: save
      ? {
          label: C.saveDesign,
          active: save.fav,
          disabled: save.favoriteDisabled,
          onClick: save.toggleFav
        }
      : undefined,
    add: !ordering
      ? undefined
      : confirmed
        ? {label: P.viewBag, href: S.href.bag}
        : state?.kind === 'guest'
          ? {label: P.signIn, href: S.href.signin}
          : {
              label: maximum ? C.add : P.unavailable,
              disabled: !maximum,
              pending,
              loadingLabel: P.pending,
              onClick: add
            },
    notice: !ordering
      ? {tone: 'info', title: copy.restricted}
      : state?.kind === 'invalid'
        ? {tone: 'danger', title: P.invalid}
        : state?.kind === 'failed'
          ? {tone: 'danger', title: P.failed}
          : undefined
  };
  const confirmedName = confirmed && vfLocalize(confirmed.line.name, S.lang, S.localeSettings);
  const confirmation = confirmed && {
    title: confirmed.existing ? P.existing : C.added,
    open: feedbackOpen,
    onClose: () => setFeedbackOpen(false),
    lines: [
      {
        image: product.images[0],
        name: confirmedName || product.name,
        nameKind: confirmedName ? 'title' : product.nameKind,
        meta: '× ' + S.n(confirmed.line.quantity),
        total: money(
          confirmed.line.unitAmount * confirmed.line.quantity,
          confirmed.bag.currencyCode
        )
      }
    ],
    sums: [
      {
        label: C.bagSubtotal.replace(
          '{count}',
          S.n(confirmed.bag.lines.reduce((sum, line) => sum + line.quantity, 0))
        ),
        value: money(confirmed.bag.linesAmount, confirmed.bag.currencyCode),
        strong: true
      }
    ]
  };
  return {
    ...S,
    vfAnnouncement,
    model,
    t: {...S.t, ...C, name: product.name, sub: product.id, cat: category?.label, badge: undefined},
    productId: product.id,
    recent,
    recentLabel: C.recentA + ' ' + C.recentB,
    hasRecent: recent.length > 0,
    category: category && S.shopLink(category.slug),
    stockNotice: product.stock ? undefined : copy.stockUnavailable,
    photoUnavailable: copy.photoUnavailable,
    purchase,
    configuration: undefined,
    care: {
      deliveryText: ordering ? C.totalDelivery : undefined,
      inquiry: {href: S.waWith(P.question.replace('{code}', product.id)), label: C.askWa},
      items: []
    },
    confirmation
  };
}
