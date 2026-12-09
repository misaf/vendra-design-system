// Page behavior. Edit here, then run npm run build.
import {vfLocalize} from '../../store/store-config.js';
import {vfCopy} from './copy.js';
import {VF_PRODUCTS, vfProductImage, vfProductSub} from '../../catalog/catalog.js';
import {vfShellNavigation} from '../navigation.js';
import {useStorefrontPage} from '../page-lifecycle.js';
export function useNotFound(props) {
  const vfAnnouncement = useStorefrontPage(props, 'notfound');

  const S = vfShellNavigation(props, 'notfound');
  const L = S.lang;
  const C = vfCopy(S);
  return {
    ...S,
    vfAnnouncement,
    t: {
      ...S.t,
      ...C,
      ...(props.live && {
        hA: vfLocalize(
          {en: 'Page not found', fa: 'صفحه پیدا نشد', ar: 'الصفحة غير موجودة'},
          L,
          S.localeSettings
        ),
        hB: undefined,
        hP: undefined
      })
    },
    items: props.live
      ? []
      : VF_PRODUCTS.slice(0, 4).map(p => ({
          ...S.productLink(p.id),
          images: [vfProductImage(p, L)],
          name: p.id,
          sub: vfProductSub(p, L),
          price: S.m(p.price),
          stock: p.stock
        }))
  };
}
