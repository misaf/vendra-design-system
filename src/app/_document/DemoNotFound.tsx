'use client';

import {StorefrontScreen} from './StorefrontScreen';
import NotFoundScreen from '../../storefront/shell/not-found/NotFoundScreen';
import {VF_SEO} from '../../storefront/shell/seo.js';

export default function DemoNotFound() {
  return (
    <StorefrontScreen
      address="notfound/"
      view="notfound"
      fallbackLang={null}
      initialTags={VF_SEO.headTags({noindex: true})}
    >
      <NotFoundScreen />
    </StorefrontScreen>
  );
}
