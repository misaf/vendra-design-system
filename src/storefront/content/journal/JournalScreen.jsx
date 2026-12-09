'use client';

import React from 'react';
import {useStorefrontPageProps} from '../../session/page-context';
import {useJournal} from './useJournal.js';
import {View} from './JournalView.jsx';

// Props a standalone preview starts with.
export const defaults = {lang: 'en', tenant: 'default', mobile: false};

/** @param {import('../../session/page-context').StorefrontPreviewProps & {
 * stories?: Omit<import('../laravel/journal').JournalStory, 'slugs'>[]
 * }} props */
export default function StorefrontJournal(props) {
  const page = useStorefrontPageProps(props);
  return <View v={{...page, ...useJournal(page, props.stories)}} />;
}
