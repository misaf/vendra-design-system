'use client';

import React from 'react';
import {demoProductCodes, readDemoProduct} from '../../demo/catalog.mjs';
import ProductScreen from '../../storefront/catalog/product/ProductScreen.jsx';
import {vfPageRoute} from '../../storefront/shell/routing.js';

export const defaults = {lang: 'en', tenant: 'default', mobile: false};

export default function DemoProductPreview(props) {
  const code = vfPageRoute(props).id;
  const {lang = 'en', localeSettings} = props;
  const fixture =
    readDemoProduct(code, lang, localeSettings) ??
    readDemoProduct(demoProductCodes()[0], lang, localeSettings);
  return <ProductScreen {...props} {...fixture} />;
}
