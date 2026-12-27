import React from 'react';
import {sampleJournal} from './sample-journal.js';
import {publicJournal} from './journal-model.ts';
import {contentComposition} from '../content-composition.ts';
import {vfCopy} from './copy.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {vfPageRoute, vfRouteUrl} from '../../shell/routing.js';
import {VF_STORE} from '../../store/store-config.js';
import {searchIndex, matchesSearch} from '../../catalog/search-index.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
/** @param {import('../content-contract.ts').JournalStory[]} [stories] */
export function useJournal(props, stories) {
  const vfAnnouncement = useStorefrontPage(props, 'journal');
  const [{category, query}, setFilters] = React.useState({category: 'all', query: ''});
  const S = vfShellNavigation(props, 'journal');
  const L = S.lang;
  const C = vfCopy(S);
  const route = vfPageRoute(props);
  const result = contentComposition(
    stories === undefined
      ? undefined
      : {kind: 'found', value: publicJournal(stories, C.migration.all, L, S.localeSettings)},
    props.live,
    () => sampleJournal(L, S.localeSettings)
  );
  const model = result.kind === 'found' ? result.value : {categories: [], stories: []};
  const noPublished = !model.stories.length;
  const all = model.stories.filter(
    story =>
      (category === 'all' || story.category?.id === category) &&
      (!query.trim() || matchesSearch(searchIndex(story.searchText), query))
  );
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
    emptyMessage:
      result.kind !== 'found'
        ? C.migration.unavailable
        : noPublished
          ? C.migration.noPublished
          : C.migration.empty,
    t: {
      ...S.t,
      ...C,
      ...(result.kind === 'found' ? result.value.heading : undefined)
    },
    cats: model.categories.map(({id, label}) => ({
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
