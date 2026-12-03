// Product lists in analytics (components/utils/analytics.js): view_item_list when a list of products
// is shown, select_item when one of its cards is opened. A list keeps one id and an English name
// in every language, so reports compare lists rather than translations. Items are the products'
// codes with their position in the list.
import React from 'react';

export const VF_LISTS = {
  shop: 'Shop results',
  home_featured: 'Home featured',
  home_studio: 'Home studio',
  search: 'Search results',
  recent: 'Recently viewed'
};

const listParams = id => ({item_list_id: id, item_list_name: VF_LISTS[id] || id});
const listItems = (track, products, start) =>
  products.map((product, offset) => ({...track.item(product), index: start + offset}));

// view_item_list for these products, numbered from `start` (a list that grew reports its new part).
export function vfViewList(track, id, products, start = 0) {
  if (!track || !products.length) return;
  track.event('view_item_list', {...listParams(id), items: listItems(track, products, start)});
}

// A card's onClick: which product was opened, from which list and where in it. The link navigates
// as before; this only reports.
export function vfSelectItem(track, id, product, index) {
  return () =>
    track?.event('select_item', {...listParams(id), items: listItems(track, [product], index)});
}

// Report changes to a committed list. If the previous items are still a prefix, report only the
// additional items. Keep the returned IDs for the next commit.
export function vfReportList(track, id, products, before = []) {
  const ids = products.map(product => product.id);
  const samePrefix = before.every((value, index) => value === ids[index]);
  if (samePrefix && ids.length === before.length) return before;
  const start = samePrefix && before.length < ids.length ? before.length : 0;
  vfViewList(track, id, products.slice(start), start);
  return ids;
}

// Track the committed products for this list for as long as its screen is mounted.
export function useListImpressions(track, id, products) {
  const reported = React.useRef([]);
  React.useEffect(() => {
    reported.current = vfReportList(track, id, products, reported.current);
  }, [track, id, products]);
}
