'use client';
import React from 'react';
import {useStorefrontPageProps} from '../../session/page-context';
import {VF_STORE, vfLanguage} from '../../store/store-config.js';
import {catalogReader} from '../catalog-reader.ts';
import {useShop} from './useShop.js';
import {View} from './ShopView.jsx';

export const defaults = {lang: 'en', tenant: 'default', mobile: false, frame: 'soft'};

export default function StorefrontShop(props) {
  const pageProps = useStorefrontPageProps(props);
  const settings = pageProps.localeSettings || VF_STORE;
  const reader = catalogReader(
    props.catalog,
    pageProps.live,
    vfLanguage(pageProps.lang, settings),
    settings
  );
  return <View v={{...pageProps, ...useShop(pageProps, reader)}} />;
}
