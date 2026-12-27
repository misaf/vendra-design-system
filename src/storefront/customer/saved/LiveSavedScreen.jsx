'use client';
import React, {useContext} from 'react';
import {StorefrontPageContext} from '../../session/page-context';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {vfCopy} from './copy.js';
import {liveWishlistCopy} from './live-copy';
import {useLiveWishlist} from './live-wishlist-context';
import {usePublicSavedModel} from './usePublicSavedModel.ts';
import {View} from './SavedView.jsx';

export default function LiveSavedScreen() {
  const props = useContext(StorefrontPageContext);
  const S = vfShellNavigation(props, 'saved');
  const vfAnnouncement = useStorefrontPage(props, 'saved');
  const wishlist = useLiveWishlist();
  const copy = liveWishlistCopy(S.lang, S.localeSettings);
  const text = vfCopy(S);
  const model = usePublicSavedModel(wishlist, S.productLink, copy.unavailable);
  return (
    <View
      v={{
        ...S,
        vfAnnouncement,
        t: {...S.t, ...text, ...copy, hA: copy.title, hB: undefined},
        saved: model
      }}
    />
  );
}
