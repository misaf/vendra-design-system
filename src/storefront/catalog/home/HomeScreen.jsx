'use client';

import React from 'react';
import {useStorefrontPageProps} from '../../session/page-context';
import {VF_STORE, vfLanguage} from '../../store/store-config.js';
import {HomeActionBoundary} from './home-action-boundary.tsx';
import {legacyHomeModel} from './legacy-home-model.ts';
import {useHome} from './useHome.js';
import {View} from './HomeView.jsx';

// Props a standalone preview starts with.
export const defaults = {lang: 'en', tenant: 'default', mobile: false, frame: 'soft'};

function HomeContent({pageProps, model}) {
  return <View v={{...pageProps, ...useHome(pageProps, model)}} />;
}

export default function StorefrontHome(props) {
  const pageProps = useStorefrontPageProps(props);
  const settings = pageProps.localeSettings || VF_STORE;
  const lang = vfLanguage(pageProps.lang, settings);
  const model = props.home || legacyHomeModel(pageProps.live, lang, settings);
  return (
    <HomeActionBoundary model={model} lang={lang} ready={pageProps.ready} store={pageProps.store}>
      <HomeContent pageProps={pageProps} model={model} />
    </HomeActionBoundary>
  );
}
