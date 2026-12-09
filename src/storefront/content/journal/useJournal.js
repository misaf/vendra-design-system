import React from 'react';
import {VF_JCATS, VF_POSTS} from '../journal-content.js';
import {vfJournalImage} from '../journal-images.js';
import {vfSeparator} from '../../pricing/formatting.js';
import {vfCopy} from './copy.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {vfPageRoute, vfRouteUrl} from '../../shell/routing.js';
import {VF_STORE, vfLocalize, vfCopyLanguage} from '../../store/store-config.js';
import {searchIndex, matchesSearch} from '../../catalog/search-index.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
// Each post's search index per language (searchIndex of its text), built once rather than
// on every keystroke.
const vfPostSearchIndexes = {en: new WeakMap(), fa: new WeakMap()};
function vfPostSearchIndex(post, lang, settings) {
  const indexes = vfPostSearchIndexes[vfCopyLanguage(lang, settings)];
  if (!indexes.has(post))
    indexes.set(post, searchIndex(vfLocalize(post, lang, settings).join(' ')));
  return indexes.get(post);
}
/** @param {Omit<import('../laravel/journal').JournalStory, 'slugs'>[]} [stories]
 */
export function useJournal(props, stories) {
  const vfAnnouncement = useStorefrontPage(props, 'journal');
  const [{category, query}, setFilters] = React.useState({category: 'all', query: ''});
  const S = vfShellNavigation(props, 'journal');
  const fa = vfCopyLanguage(S.lang, S.localeSettings) === 'fa';
  const L = S.lang;
  const C = vfCopy(S);
  const route = vfPageRoute(props);
  const live = props.live;
  const liveStories = stories ?? [];
  const noPublished = live && !liveStories.length;
  const liveCategories = new Map(
    liveStories.flatMap(({category}) => (category ? [[category.id, category.label]] : []))
  );
  const categories = live
    ? [['all', C.migration.all], ...liveCategories]
    : [...VF_JCATS, ['updates', 'Updates', 'خبرها']].map(([id, en, faLabel]) => [
        id,
        fa ? faLabel : en
      ]);
  const all = live
    ? liveStories
        .filter(
          story =>
            (category === 'all' || story.category?.id === category) &&
            (!query.trim() || matchesSearch(searchIndex(story.title + ' ' + story.excerpt), query))
        )
        .map(story => ({
          ...story,
          meta: story.category?.label,
          href: vfRouteUrl({view: 'post', lang: L, post: story.slug, live: true})
        }))
    : VF_POSTS.filter(
        p =>
          (category === 'all' || p.cat === category) &&
          (!query.trim() || matchesSearch(vfPostSearchIndex(p, L, S.localeSettings), query))
      ).map(p => {
        const c = VF_JCATS.find(x => x[0] === p.cat);
        return {
          href: vfRouteUrl({
            view: 'post',
            post: p.id,
            lang: L
          }),
          title: vfLocalize(p, L, S.localeSettings)[0],
          image: vfJournalImage(p.image),
          excerpt: vfLocalize(p, L, S.localeSettings)[1],
          meta: [
            fa ? c[2] : c[1],
            vfLocalize(p, L, S.localeSettings)[3],
            vfLocalize(p, L, S.localeSettings)[2]
          ].join(vfSeparator(L))
        };
      });
  // One page of posts (?page=2); a page past the end shows the last one.
  const size = VF_STORE.journalPageSize;
  const pageCount = Math.max(1, Math.ceil(all.length / size));
  const current = Math.min(route.page || 1, pageCount);
  const list = all.slice((current - 1) * size, current * size);
  const pageHref = number => vfRouteUrl({view: 'journal', lang: L, page: number});
  // A new filter or search starts again from the first page, replacing the history entry.
  const updateFilters = patch => {
    setFilters(filters => ({...filters, ...patch}));
    if (current > 1) props.go?.({view: 'journal', lang: L}, true);
  };
  return {
    ...S,
    vfAnnouncement,
    migration: C.migration,
    q: query,
    showSearch: !noPublished,
    setQ: value => updateFilters({query: value}),
    clear: noPublished ? undefined : () => updateFilters({query: '', category: 'all'}),
    loading: route.demo === 'loading',
    noStories: !all.length,
    emptyMessage: noPublished ? C.migration.noPublished : C.migration.empty,
    t: {
      ...S.t,
      ...C
    },
    cats: (live && !liveCategories.size ? [] : categories).map(([id, label]) => ({
      label,
      on: category === id,
      pick: () => updateFilters({category: id})
    })),
    // The first page leads with a featured story; later pages are all in the grid.
    hasLead: route.demo !== 'loading' && current === 1 && list.length > 0,
    lead: list[0] || {},
    rest: route.demo === 'loading' ? [] : current === 1 ? list.slice(1) : list,
    paging: {
      page: current,
      pageCount: route.demo === 'loading' ? 1 : pageCount,
      href: pageHref,
      // In the site, a page changes in place (the router scrolls to the top).
      onChange: props.go ? number => props.go({view: 'journal', lang: L, page: number}) : undefined
    }
  };
}
