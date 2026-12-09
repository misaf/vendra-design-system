'use client';

import React from 'react';
import {useStorefrontPageProps} from '../../session/page-context';
import {useLiveProduct} from './useLiveProduct.js';
import {useProduct} from './useProduct.js';
import {View} from './ProductView.jsx';

export default function StorefrontProduct({product, details, liveOffer = false, ...previewProps}) {
  const pageProps = {...useStorefrontPageProps(previewProps), product, details};
  return liveOffer ? <LiveProduct props={pageProps} /> : <DemoProduct props={pageProps} />;
}

function LiveProduct({props}) {
  return <View v={{...props, ...useLiveProduct(props, props.product, props.details)}} />;
}

function DemoProduct({props}) {
  return <View v={{...props, ...useProduct(props)}} />;
}
