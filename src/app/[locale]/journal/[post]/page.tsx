import {VF_POSTS} from '@storefront/src/storefront/content/journal-content.js';

export {journalPage as default} from '../../../_routing/journal-page';

export function generateStaticParams() {
  return VF_POSTS.map(({id}) => ({post: id}));
}
