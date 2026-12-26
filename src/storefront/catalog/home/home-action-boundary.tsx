'use client';

import React, {type ReactNode} from 'react';
import {HomeActionsContext} from './home-actions.ts';
import type {HomeActions, HomeModel, NewsletterOutcome} from './home-contract.ts';
import {useSavedItems} from '../../customer/useSavedItems.js';
import {useLiveWishlist, wishlistControl} from '../../customer/saved/live-wishlist-context.ts';
import {vfAccountLoad, vfAccountPhone} from '../../customer/account-data.js';
import {useStorefrontApi, vfLiveStore} from '../../session/useStorefrontApi.js';
import {vfAssetBase, vfStoredValue} from '../../../platform/browser/environment.js';

type ActionProps = {
  model: HomeModel;
  lang: string;
  ready?: boolean;
  store?: Parameters<typeof useSavedItems>[0];
  children: ReactNode;
};

function DemoActions({children, store, lang, ready, model}: ActionProps) {
  const saved = useSavedItems(store);
  const getApi = useStorefrontApi();
  const enabled = model.newsletter.kind === 'ready';
  const actions: HomeActions = {
    favorite: product => ({
      fav: saved.ids.includes(product.id),
      toggleFav: () => saved.toggle(product.id)
    }),
    newsletter: {
      initial() {
        const accountPhone = enabled && ready !== false && vfAccountPhone();
        const profile = accountPhone ? vfAccountLoad(accountPhone, lang).profile : {};
        return {
          email: profile.email || '',
          confirmed: enabled && ready !== false ? vfStoredValue('vf-newsletter') || '' : '',
          confirmation: vfLiveStore(getApi()) ? 'subscription' : 'preview'
        };
      },
      async submit(email) {
        const api = getApi();
        if (!enabled || !api) return {kind: 'unsupported'};
        const accountPhone = ready !== false && vfAccountPhone();
        const profile = accountPhone ? vfAccountLoad(accountPhone, lang).profile : {};
        try {
          await api.newsletter(email, profile.name);
          try {
            localStorage.setItem('vf-newsletter', email);
          } catch {}
          return {kind: 'accepted', confirmation: vfLiveStore(api) ? 'subscription' : 'preview'};
        } catch {
          return {kind: 'failed'};
        }
      }
    }
  };
  return <HomeActionsContext.Provider value={actions}>{children}</HomeActionsContext.Provider>;
}

async function submitNewsletter(email: string, lang: string): Promise<NewsletterOutcome> {
  try {
    const response = await fetch(vfAssetBase() + 'api/newsletter-subscriptions/', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'Accept-Language': lang},
      body: JSON.stringify({email}),
      redirect: 'error'
    });
    if (response.status === 204) return {kind: 'accepted', confirmation: 'subscription'};
    if (response.status === 422) return {kind: 'invalid'};
    if (response.status === 429) return {kind: 'limited'};
    if (response.status === 404) return {kind: 'unsupported'};
    return {kind: 'failed'};
  } catch {
    return {kind: 'failed'};
  }
}

function PublicActions({children, model, lang}: ActionProps) {
  const wishlist = useLiveWishlist();
  const actions: HomeActions = {
    favorite: product =>
      model.saved === 'customer' ? (wishlistControl(wishlist, product.laravelId) ?? {}) : {},
    newsletter: {
      initial: () => ({email: '', confirmed: '', confirmation: 'subscription'}),
      submit: email =>
        model.newsletter.kind === 'ready'
          ? submitNewsletter(email, lang)
          : Promise.resolve({kind: 'unsupported'})
    }
  };
  return <HomeActionsContext.Provider value={actions}>{children}</HomeActionsContext.Provider>;
}

/** Compose the feature's client operations from declared action capabilities. */
export function HomeActionBoundary(props: ActionProps) {
  const {model} = props;
  const Actions =
    model.saved === 'local' ||
    (model.newsletter.kind === 'ready' && model.newsletter.value.confirmation === 'preview')
      ? DemoActions
      : PublicActions;
  return <Actions {...props} />;
}
