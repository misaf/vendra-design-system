import {useLiveWishlist, wishlistControl} from '../../customer/saved/live-wishlist-context.ts';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {liveCatalogCopy} from '../live-copy.js';
import {vfCopy} from './copy.js';

export function useLiveProduct(props, product, details) {
  const wishlist = useLiveWishlist();
  const shell = vfShellNavigation(props, 'product');
  const vfAnnouncement = useStorefrontPage(props, 'product');
  const copy = liveCatalogCopy(shell.lang, shell.localeSettings);
  return {
    ...shell,
    vfAnnouncement,
    t: {...shell.t, ...vfCopy(shell), name: product.name, sub: product.id},
    productId: product.id,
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
