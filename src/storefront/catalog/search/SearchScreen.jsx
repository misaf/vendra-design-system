'use client';
import React from 'react';
import {useStorefrontPageProps} from '../../session/page-context';
import {VF_STORE, vfLanguage} from '../../store/store-config.js';
import {catalogReader} from '../catalog-reader.ts';
import {useSearch} from './useSearch.js';
import {View} from './SearchView.jsx';

export const defaults = {lang: 'en', tenant: 'default', mobile: false};

export default function StorefrontSearch(props) {
  const pageProps = useStorefrontPageProps(props);
  const settings = pageProps.localeSettings || VF_STORE;
  const reader = catalogReader(
    props.catalog,
    pageProps.live,
    vfLanguage(pageProps.lang, settings),
    settings
  );
  return <View v={{...pageProps, ...useSearch(pageProps, reader)}} />;
}
