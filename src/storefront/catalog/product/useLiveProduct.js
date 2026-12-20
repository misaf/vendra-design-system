import {useLiveWishlist, wishlistControl} from '../../customer/saved/live-wishlist-context.ts';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {liveCatalogCopy} from '../live-copy.js';
import {vfCopy} from './copy.js';
import {useLiveRecentlyViewed} from './useLiveRecentlyViewed.js';

export function useLiveProduct(props, product, details) {
  const wishlist = useLiveWishlist();
  const shell = vfShellNavigation(props, 'product');
  const vfAnnouncement = useStorefrontPage(props, 'product');
  const copy = liveCatalogCopy(shell.lang, shell.localeSettings);
  const productCopy = vfCopy(shell);
  const recent = useLiveRecentlyViewed(product.id, shell.lang).map(item => ({
    ...item,
    ...shell.productLink(item.id)
  }));
  return {
    ...shell,
    vfAnnouncement,
    t: {...shell.t, ...productCopy, name: product.name, sub: product.id},
    productId: product.id,
    recent,
    recentLabel: productCopy.recentA + ' ' + productCopy.recentB,
    hasRecent: recent.length > 0,
    productImages: product.images,
    liveOrdering: props.liveOrdering,
    laravelProductId: product.laravelId,
    liveSave: wishlistControl(wishlist, product.laravelId),
    details,
    stock: product.stock,
    stockNotice: product.stock ? undefined : copy.stockUnavailable,
    photoUnavailable: copy.photoUnavailable,
    orderingUnavailable: copy.restricted
  };
}
