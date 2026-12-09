'use client';

import React from 'react';
import {useStorefrontPageProps} from '../../session/page-context';
import {useLiveSearch} from './useLiveSearch.js';
import {useSearch} from './useSearch.js';
import {View} from './SearchView.jsx';

// Props a standalone preview starts with.
export const defaults = {lang: 'en', tenant: 'default', mobile: false};

export default function StorefrontSearch(props) {
  const pageProps = useStorefrontPageProps(props);
  return props.catalog ? (
    <LiveSearch props={pageProps} products={props.catalog.products} />
  ) : (
    <DemoSearch props={pageProps} />
  );
}

function LiveSearch({props, products}) {
  return <View v={{...props, ...useLiveSearch(props, products)}} />;
}

function DemoSearch({props}) {
  return <View v={{...props, ...useSearch(props)}} />;
}
