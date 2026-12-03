import {vfBrand, vfBrandUrl} from '../store/brand.js';
import {
  VF_STORE,
  vfDefaultLanguage,
  vfLocale,
  vfLocalize,
  vfCopyLanguage
} from '../store/store-config.js';
import {vfShellCopy} from './shell.js';
import {
  VF_ROUTE_EXTRA,
  vfCanonicalRoute,
  vfPageRoute,
  vfRouteRefined,
  vfRouteUrl
} from './routing.js';
import {VF_SEO} from './seo.js';
import {vfTenant} from '../../platform/tenant/tenant.js';

// Build metadata for both the Next.js export and browser navigation. A page can supply its own
// preview image, price and structured data. Canonical and alternate URLs come from the route.
export function vfPageHead(props, view, heading, head = {}) {
  const settings = props.localeSettings || VF_STORE;
  const lang = vfLocale(props.lang, settings).code;
  const tenant = vfTenant(props.tenant);
  const image = head.image?.src
    ? head.image
    : {
        src: vfBrandUrl(
          vfLocalize(vfBrand(tenant).ogImage, lang, settings) ||
            `assets/social/og-default-${vfCopyLanguage(lang, settings)}.png`
        ),
        alt: vfShellCopy(lang, settings).brand,
        width: 1200,
        height: 630
      };
  const route = {...VF_ROUTE_EXTRA[view], ...vfPageRoute(props), view};
  const canonical = vfCanonicalRoute(route);
  return {
    title: heading + ' · ' + vfShellCopy(lang, settings).brand,
    description: head.description || heading,
    image: image.src,
    imageAlt: image.alt,
    imageWidth: image.width,
    imageHeight: image.height,
    price: head.price,
    url: ['notfound', 'error'].includes(view) ? undefined : vfRouteUrl({...canonical, lang}),
    locale: lang,
    type: head.type || 'website',
    structuredData: head.structuredData,
    noindex: VF_SEO.isNoindex(view) || view === 'signin' || vfRouteRefined(route),
    alternates: {
      ...Object.fromEntries(
        settings.languages.map(language => [language, vfRouteUrl({...canonical, lang: language})])
      ),
      'x-default': vfRouteUrl({...canonical, lang: vfDefaultLanguage(settings)})
    }
  };
}
