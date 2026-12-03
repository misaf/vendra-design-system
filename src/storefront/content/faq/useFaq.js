// Page behavior. Edit here, then run npm run build.
import {vfCopy} from './copy.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {vfFaqData} from '../../shell/structured-data.js';
export function useFaq(props) {
  const S = vfShellNavigation(props, 'faq');
  const C = vfCopy(S);
  const groups = C.groups.map(([id, title, items]) => ({
    id: 'faq-' + id,
    title,
    open: id === 'delivery' ? 'zones' : undefined,
    items: items.map(([id, title, content]) => ({
      id,
      title,
      content
    }))
  }));
  // Search engines read the questions and answers as an FAQPage (structured-data.js).
  const vfAnnouncement = useStorefrontPage(props, 'faq', {structuredData: [vfFaqData(groups)]});
  return {
    ...S,
    vfAnnouncement,
    t: {
      ...S.t,
      ...C
    },
    groups
  };
}
