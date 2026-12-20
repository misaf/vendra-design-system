'use client';

import React, {useContext} from 'react';
import {Alert} from '../../../design-system/components/Alert/Alert.jsx';
import {Button} from '../../../design-system/components/Button/Button.jsx';
import {SectionHeader} from '../../../design-system/components/SectionHeader/SectionHeader.jsx';
import {StorefrontPageContext} from '../../session/page-context';
import {Shell} from '../../shell/components/Shell.jsx';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {StorefrontSavedEmpty} from './components/StorefrontSavedEmpty/StorefrontSavedEmpty.jsx';
import {StorefrontSavedLayout} from './components/StorefrontSavedLayout/StorefrontSavedLayout.jsx';
import {StorefrontSavedResults} from './components/StorefrontSavedResults/StorefrontSavedResults.jsx';
import {vfCopy} from './copy.js';
import {liveWishlistCopy} from './live-copy';
import {useLiveWishlist} from './live-wishlist-context';

export default function LiveSavedScreen() {
  const props = useContext(StorefrontPageContext);
  const wishlist = useLiveWishlist();
  const v = vfShellNavigation(props, 'saved');
  const announcement = useStorefrontPage(props, 'saved');
  const copy = liveWishlistCopy(v.lang, v.localeSettings);
  const text = vfCopy(v);
  const {state, pending, refresh, toggle} = wishlist;
  const items = state.kind === 'ready' ? state.items : [];
  const catalog = state.kind === 'ready' ? state.products : undefined;
  const products = items.map(({sellableId}) => {
    const product = catalog?.[sellableId];
    return {
      ...product,
      id: sellableId,
      nameKind: product?.nameKind ?? 'title',
      name: product?.name ?? copy.unavailable,
      ...(product && v.productLink(product.id)),
      remove: () => toggle(sellableId)
    };
  });

  return (
    <Shell
      v={{...v, vfAnnouncement: announcement}}
      sticky={null}
      content={
        <StorefrontSavedLayout
          added={null}
          heading={<SectionHeader level="h1" title={copy.title} />}
          notice={
            <>
              {state.kind === 'loading' && <p role="status">{copy.loading}</p>}
              {state.kind === 'guest' && (
                <>
                  <p>{copy.guest}</p>
                  <Button href={v.href.signin}>{copy.signIn}</Button>
                </>
              )}
              {state.kind === 'failed' && (
                <Alert
                  tone="danger"
                  title={copy.loadFailed}
                  action={
                    <Button variant="secondary" onClick={refresh}>
                      {copy.retry}
                    </Button>
                  }
                />
              )}
            </>
          }
          showResults={products.length > 0}
          results={
            <StorefrontSavedResults
              products={products}
              labels={{photo: v.t.photo, unsave: text.unsave}}
              busy={pending}
            />
          }
          showEmpty={state.kind === 'ready' && !products.length}
          empty={
            <StorefrontSavedEmpty
              title={text.emptyA}
              accent={text.emptyB}
              body={text.emptyP}
              browse={{href: v.href.shop, label: text.browse}}
            />
          }
        />
      }
    />
  );
}
