// Page behavior. Edit here, then run npm run build.
import {faqPageCopy, vfCopy} from './copy.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {vfFaqData} from '../../shell/structured-data.js';
/** @param {import('../laravel/faq').LiveFaq} [faq] */
export function useFaq(props, faq) {
  const S = vfShellNavigation(props, 'faq');
  const C = faqPageCopy(S.lang, S.localeSettings);
  const groups = props.live
    ? faq?.kind === 'found'
      ? faq.groups
      : []
    : vfCopy(S).groups.map(([id, title, items]) => ({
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
  const vfAnnouncement = useStorefrontPage(props, 'faq', {
    structuredData: groups.length ? [vfFaqData(groups)] : []
  });
  return {
    ...S,
    vfAnnouncement,
    t: {
      ...S.t,
      ...C
    },
    groups,
    live: !!props.live,
    unavailable: props.live && faq?.kind !== 'found'
  };
}
