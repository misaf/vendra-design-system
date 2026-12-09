'use client';

import React from 'react';
import {useStorefrontPageProps} from '../../session/page-context';
import {useLiveShop} from './useLiveShop.js';
import {useShop} from './useShop.js';
import {View} from './ShopView.jsx';

// Props a standalone preview starts with.
export const defaults = {lang: 'en', tenant: 'default', mobile: false, frame: 'soft'};

export default function StorefrontShop(props) {
  const pageProps = useStorefrontPageProps(props);
  return props.catalog ? (
    <LiveShop props={pageProps} catalog={props.catalog} />
  ) : (
    <DemoShop props={pageProps} />
  );
}

function LiveShop({props, catalog}) {
  return <View v={{...props, ...useLiveShop(props, catalog)}} />;
}

function DemoShop({props}) {
  return <View v={{...props, ...useShop(props)}} />;
}
