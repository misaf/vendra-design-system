import React from 'react';
import {useLiveWishlist, wishlistControl} from '../../customer/saved/live-wishlist-context.ts';
import {useSavedItems} from '../../customer/useSavedItems.js';
import {VF_NAV} from '../../../platform/browser/page-focus.js';
import {vfCopy} from './copy.js';
import {VF_PRODUCTS, vfProductBadge, vfProductImage, vfProductSub} from '../catalog.js';
import {vfSeparator} from '../../pricing/formatting.js';
import {vfAccountLoad, vfAccountPhone} from '../../customer/account-data.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {vfRouteUrl} from '../../shell/routing.js';
import {VF_CATEGORY_COPY, VF_SHOP_OCCASIONS, VF_SHOP_OCCASION_COPY} from '../categories.js';
import {VF_CATEGORY_SLUGS} from '../product-categories.js';
import {vfCategoryImage} from '../category-images.js';
import {vfJournalImage} from '../../content/journal-images.js';
import {VF_STORE, vfCopyLanguage, vfLocalize} from '../../store/store-config.js';
import {VF_JCATS, VF_POSTS} from '../../content/journal-content.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {vfFloristData} from '../../shell/structured-data.js';
import {useListImpressions, vfSelectItem} from '../../../platform/browser/list-tracking.js';
import {vfAssetBase, vfStoredValue} from '../../../platform/browser/environment.js';
import {useStorefrontApi, vfLiveStore} from '../../session/useStorefrontApi.js';
import {liveCatalogCopy} from '../live-copy.js';
import {useStorefrontAnalytics} from '../../session/useStorefrontAnalytics.js';

export function useHome(props) {
  const liveWishlist = useLiveWishlist();
  const track = useStorefrontAnalytics();
  const vfAnnouncement = useStorefrontPage(props, 'home', {
    structuredData: props.live
      ? undefined
      : [vfFloristData(props.lang, undefined, props.localeSettings)]
  });
  const savedItems = useSavedItems(props.store);
  const S = vfShellNavigation(props, 'home');
  const L = vfCopyLanguage(S.lang, S.localeSettings);
  const fa = L === 'fa';
  const C = vfCopy(S);
  const newsletter = useNewsletter(
    !props.live && S.features.newsletter && props.ready !== false,
    C,
    S.lang,
    props.live
  );
  const inStock = props.live ? [] : VF_PRODUCTS.filter(p => p.inStock !== false);
  const featured = VF_STORE.featuredProducts
    .map(id => inStock.find(p => p.id === id))
    .filter(Boolean);
  const others = inStock.filter(p => !featured.includes(p));
  const studio = others.length >= 4 ? others : inStock;
  useListImpressions(track, 'home_featured', featured);
  useListImpressions(track, 'home_studio', studio);
  const card = list => (p, index) => ({
    select: vfSelectItem(track, list, p, index),
    fav: savedItems.ids.includes(p.id),
    toggleFav: () => savedItems.toggle(p.id),
    ...S.productLink(p.id),
    images: [vfProductImage(p, L)],
    name: p.id,
    sub: vfProductSub(p, S.lang),
    badge: vfProductBadge(p, L),
    price: S.m(p.price),
    stock: p.stock
  });
  const liveCopy = props.live && liveCatalogCopy(S.lang, S.localeSettings);
  const catalog = props.catalog;
  const liveProducts = catalog?.products.map(product => ({
    ...product,
    ...S.productLink(product.id),
    ...wishlistControl(liveWishlist, product.laravelId)
  }));
  return {
    ...S,
    vfAnnouncement,
    frame: props.frame ?? 'soft',
    t: {
      ...S.t,
      ...C,
      ...(liveCopy && {
        newEb: undefined,
        newA: liveCopy.catalog,
        newB: undefined,
        newText: liveProducts?.length ? undefined : liveCopy.empty,
        newsBody: C.newsLiveBody
      })
    },
    // The shop's categories, in the store's order, as the round row at the top.
    categories: props.live
      ? catalog?.categories.map(category => ({...category, ...S.shopLink(category.slug)}))
      : VF_CATEGORY_SLUGS.map(slug => ({
          ...S.shopLink(slug),
          label: vfLocalize(VF_CATEGORY_COPY, S.lang, S.localeSettings)[slug],
          image: vfCategoryImage(slug)
        })),
    occasions: props.live
      ? []
      : VF_SHOP_OCCASIONS.map(id => {
          const designs = VF_PRODUCTS.filter(product => product.occasions.includes(id));
          return {
            ...S.occasionLink(id),
            label: vfLocalize(VF_SHOP_OCCASION_COPY, S.lang, S.localeSettings)[id],
            count: C.designCount(designs.length),
            image: designs.length ? vfProductImage(designs[0], L) : undefined
          };
        }),
    // The studio's ready-made designs, in its order; the studio collection leaves them
    // out while at least four other designs remain (a small catalogue shows them all).
    featured: featured.map(card('home_featured')),
    readyHref: vfRouteUrl({view: 'shop', lang: S.lang, cat: 'all', filters: ['ready']}),
    products: props.live ? liveProducts : studio.map(card('home_studio')),
    weddings: S.features.weddings ? {href: S.href.weddings} : null,
    // The latest journal posts, newest first as the journal lists them.
    posts: !S.features.journal
      ? []
      : props.live
        ? (props.journalStories ?? []).map(story => ({
            href: vfRouteUrl({view: 'post', post: story.slug, lang: S.lang, live: true}),
            title: story.title,
            image: story.image,
            excerpt: story.excerpt,
            meta: story.category?.label
          }))
        : VF_POSTS.slice(0, VF_STORE.homePosts).map(post => {
            const category = VF_JCATS.find(item => item[0] === post.cat);
            return {
              href: vfRouteUrl({view: 'post', post: post.id, lang: S.lang}),
              title: post[L][0],
              image: vfJournalImage(post.image),
              excerpt: post[L][1],
              meta: (fa ? category[2] : category[1]) + vfSeparator(L) + post[L][3]
            };
          }),
    newsletter: S.features.newsletter && newsletter
  };
}

async function submitLiveNewsletter(email, lang) {
  const response = await fetch(vfAssetBase() + 'api/newsletter-subscriptions/', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', 'Accept-Language': lang},
    body: JSON.stringify({email}),
    redirect: 'error'
  });
  if (response.status === 204) return;
  if (response.status === 422) return 'invalid';
  if (response.status === 429) return 'limited';
  return 'failed';
}

function useNewsletter(readCustomerData, copy, lang, live) {
  const track = useStorefrontAnalytics();
  const getApi = useStorefrontApi();
  const [submission, setSubmission] = React.useState(
    /** @type {{draft?: string, sending?: boolean, done?: string, error?: 'invalid' | 'limited' | 'failed'}} */ ({})
  );
  const pending = React.useRef(false);
  const signedUp = submission.done || (readCustomerData && vfStoredValue('vf-newsletter')) || '';
  const accountPhone = readCustomerData && vfAccountPhone();
  const profile = accountPhone ? vfAccountLoad(accountPhone, lang).profile : {};
  const draft = submission.draft ?? profile.email ?? '';

  React.useEffect(() => {
    // Only focus a new confirmation, after it has rendered. Reloads restore it without moving focus.
    if (submission.done) document.getElementById('vf-news-done')?.focus();
  }, [submission.done]);

  return {
    open: !signedUp,
    done: !!signedUp,
    doneText: (live || vfLiveStore(getApi()) ? copy.newsDone : copy.newsDemo).replace(
      '{email}',
      '\u2066' + signedUp + '\u2069'
    ),
    draft,
    sending: !!submission.sending,
    error:
      submission.error &&
      {invalid: copy.newsError, limited: copy.newsLimited, failed: copy.newsFailed}[
        submission.error
      ],
    setDraft: value => setSubmission(current => ({...current, draft: value, error: undefined})),
    submit: async event => {
      event?.preventDefault();
      // An Enter press can submit again before React commits the disabled button.
      if (pending.current) return;
      const email = draft.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || (live && email.length > 255)) {
        setSubmission({...submission, draft, error: 'invalid'});
        VF_NAV.focusById('vf-news-email');
        return;
      }
      const api = getApi();
      if (!live && !api) return;
      pending.current = true;
      setSubmission({...submission, draft, error: undefined, sending: true});
      let error;
      try {
        if (live) error = await submitLiveNewsletter(email, lang);
        else await api.newsletter(email, profile.name);
      } catch {
        error = 'failed';
      } finally {
        pending.current = false;
      }
      if (error) {
        setSubmission(current => ({...current, sending: false, error}));
        VF_NAV.focusById('vf-news-email');
        return;
      }
      if (!live) {
        try {
          localStorage.setItem('vf-newsletter', email);
        } catch {}
      }
      track?.event('generate_lead', {lead_source: 'newsletter'});
      setSubmission({done: email});
    }
  };
}
