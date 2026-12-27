'use client';

import React from 'react';
import {useStorefrontPageProps} from '../../../session/page-context';
import {usePost} from './usePost.js';
import {View} from './PostView.jsx';

// Props a standalone preview starts with.
export const defaults = {lang: 'en', tenant: 'default', mobile: false};

/** @param {import('../../../session/page-context').StorefrontPreviewProps & {
 * article?: import('../../content-contract.ts').JournalArticle
 * }} props */
export default function StorefrontPost(props) {
  const page = useStorefrontPageProps(props);
  return <View v={{...page, ...usePost(page, props.article)}} />;
}
