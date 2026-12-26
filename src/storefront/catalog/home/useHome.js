import React from 'react';
import {VF_NAV} from '../../../platform/browser/page-focus.js';
import {vfCopy} from './copy.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {vfRouteUrl} from '../../shell/routing.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {useListImpressions, vfSelectItem} from '../../../platform/browser/list-tracking.js';
import {useStorefrontAnalytics} from '../../session/useStorefrontAnalytics.js';
import {liveCatalogCopy} from '../live-copy.js';
import {useHomeActions} from './home-actions.ts';
import {sectionHeading, visibleHomeSections} from './home-settings.ts';

const records = result => (result.kind === 'ready' ? result.value : []);

/** @param {import('./home-contract.ts').HomeModel} model */
export function useHome(props, model) {
  const track = useStorefrontAnalytics();
  const actions = useHomeActions();
  const vfAnnouncement = useStorefrontPage(props, 'home', {structuredData: model.structuredData});
  const S = vfShellNavigation(props, 'home');
  const C = vfCopy(S);
  const sectionOrder = visibleHomeSections(model);
  const catalogCopy = liveCatalogCopy(S.lang, S.localeSettings);
  const featured = records(model.featured);
  const studio = records(model.studio);
  const newsletter = useNewsletter(actions.newsletter, C);
  useListImpressions(
    track,
    'home_featured',
    sectionOrder.includes('featured') ? featured.flatMap(p => (p.tracking ? [p.tracking] : [])) : []
  );
  useListImpressions(
    track,
    'home_studio',
    sectionOrder.includes('studio') ? studio.flatMap(p => (p.tracking ? [p.tracking] : [])) : []
  );
  const card = list => (product, index) => ({
    ...product,
    ...S.productLink(product.id),
    ...actions.favorite(product),
    select: product.tracking ? vfSelectItem(track, list, product.tracking, index) : undefined
  });
  const curated = model.featuredKind === 'featured';
  const headings = {
    categories: ['title', 'titleAccent'],
    featured: ['featA', 'featB'],
    occasions: ['catA', 'catB'],
    studio: ['newA', 'newB'],
    weddings: ['wedA', 'wedB'],
    journal: ['postA', 'postB'],
    newsletter: ['newsTitle']
  };
  const labels = {
    ...S.t,
    ...C,
    ...(model.studioKind === 'catalog' && {
      newEb: undefined,
      newA: catalogCopy.catalog,
      newB: undefined,
      newLabel: catalogCopy.catalog,
      newText:
        model.studio.kind === 'failed'
          ? catalogCopy.error
          : studio.length
            ? undefined
            : catalogCopy.empty
    }),
    ...(curated && {
      featEb: undefined,
      featA: C.featuredCatalog,
      featB: undefined,
      featText: C.featuredDescription,
      featLabel: C.featuredCatalog,
      featAllLabel: C.browseShop,
      featAllShort: C.browseShop,
      featAll: C.browseShop,
      featPrev: C.prev,
      featNext: C.next
    }),
    ...(model.journalKind === 'journal' && {
      postEb: undefined,
      postA: C.journalTitle,
      postB: undefined,
      postText: C.journalDescription
    }),
    ...(model.newsletter.kind === 'ready' &&
      model.newsletter.value.confirmation === 'subscription' && {
        newsBody: C.newsLiveBody
      })
  };
  for (const id of sectionOrder) {
    const heading = sectionHeading(model, id, S.lang, S.localeSettings);
    if (heading) {
      const [title, accent] = headings[id];
      labels[title] = heading;
      if (accent) labels[accent] = undefined;
    }
  }
  return {
    ...S,
    vfAnnouncement,
    frame: props.frame ?? 'soft',
    t: labels,
    sectionOrder,
    categories: records(model.categories).map(category => ({
      ...category,
      ...S.shopLink(category.slug)
    })),
    occasions: records(model.occasions).map(occasion => ({
      ...occasion,
      ...S.occasionLink(occasion.id),
      count: C.designCount(occasion.count)
    })),
    featured: featured.map(card('home_featured')),
    readyHref: curated
      ? S.href.shop
      : vfRouteUrl({view: 'shop', lang: S.lang, cat: 'all', filters: ['ready']}),
    products: studio.map(card('home_studio')),
    weddings: model.weddings.kind === 'ready' && S.href.weddings ? {href: S.href.weddings} : null,
    posts: records(model.journal).map(story => ({
      ...story,
      href: vfRouteUrl({view: 'post', post: story.slug, lang: S.lang, live: S.live})
    })),
    newsletter: model.newsletter.kind === 'ready' && newsletter
  };
}

/** @param {import('./home-contract.ts').HomeActions['newsletter']} action */
function useNewsletter(action, copy) {
  const track = useStorefrontAnalytics();
  const [submission, setSubmission] = React.useState(
    /** @type {{draft?: string, sending?: boolean, done?: string, confirmation?: 'preview' | 'subscription', error?: 'invalid' | 'limited' | 'failed'}} */ ({})
  );
  const pending = React.useRef(false);
  const initial = action.initial();
  const signedUp = submission.done || initial.confirmed;
  const draft = submission.draft ?? initial.email;

  React.useEffect(() => {
    if (submission.done) document.getElementById('vf-news-done')?.focus();
  }, [submission.done]);

  return {
    open: !signedUp,
    done: !!signedUp,
    doneText: ((submission.confirmation || initial.confirmation) === 'subscription'
      ? copy.newsDone
      : copy.newsDemo
    ).replace('{email}', '\u2066' + signedUp + '\u2069'),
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
      if (pending.current) return;
      const email = draft.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
        setSubmission({...submission, draft, error: 'invalid'});
        VF_NAV.focusById('vf-news-email');
        return;
      }
      pending.current = true;
      setSubmission({...submission, draft, error: undefined, sending: true});
      let result;
      try {
        result = await action.submit(email);
      } catch {
        result = {kind: 'failed'};
      } finally {
        pending.current = false;
      }
      if (result.kind !== 'accepted') {
        const error =
          result.kind === 'invalid' || result.kind === 'limited' ? result.kind : 'failed';
        setSubmission(current => ({...current, sending: false, error}));
        VF_NAV.focusById('vf-news-email');
        return;
      }
      track?.event('generate_lead', {lead_source: 'newsletter'});
      setSubmission({done: email, confirmation: result.confirmation});
    }
  };
}
