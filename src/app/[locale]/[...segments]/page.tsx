import {storefrontPage} from '@storefront/src/app/_routing/route-page';
import NotFoundScreen from '../../../storefront/shell/not-found/NotFoundScreen';
import {vfDefaultLanguage} from '@storefront/src/storefront/store/store-config.js';

export function generateStaticParams({params}: {params: {locale: string}}) {
  return params.locale === vfDefaultLanguage()
    ? [{segments: ['_fallback']}, {segments: ['notfound']}]
    : [{segments: ['notfound']}];
}

export default storefrontPage(
  ({segments}: {segments: string[]}) => segments.map(encodeURIComponent).join('/'),
  NotFoundScreen,
  {
    fallback: true
  }
);
