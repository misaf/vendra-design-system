// Page behavior. Edit here, then run npm run build.
import {faqPageCopy, vfCopy} from './copy.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {vfFaqData} from '../../shell/structured-data.js';
import {contentComposition} from '../content-composition.ts';
/** @param {import('../content-contract.ts').FaqResult} [faq] */
export function useFaq(props, faq) {
  const S = vfShellNavigation(props, 'faq');
  const C = faqPageCopy(S.lang, S.localeSettings);
  /** @type {import('../content-contract.ts').ContentResult<import('../content-contract.ts').FaqModel>} */
  const selected = contentComposition(
    faq ? {kind: 'found', value: {result: faq, preserveLineBreaks: true}} : undefined,
    props.live,
    /** @returns {import('../content-contract.ts').ContentResult<import('../content-contract.ts').FaqModel>} */
    () => ({
      kind: 'found',
      value: {
        result: {
          kind: 'found',
          groups: vfCopy(S).groups.map(([id, title, items]) => ({
            id: 'faq-' + id,
            title,
            open: id === 'delivery' ? 'zones' : undefined,
            items: items.map(([id, title, content]) => ({id, title, content}))
          }))
        },
        preserveLineBreaks: false,
        sampleNotice: C.sample
      }
    })
  );
  /** @type {import('../content-contract.ts').FaqModel} */
  const model =
    selected.kind === 'found'
      ? selected.value
      : {result: {kind: 'unavailable'}, preserveLineBreaks: true};
  const groups = model.result.kind === 'found' ? model.result.groups : [];
  const contact = S.href.contact
    ? {
        title: C.helpTitle,
        body: model.sampleNotice ? C.helpBody : C.publicHelp,
        note: model.sampleNotice,
        whatsapp: S.waHref ? {href: S.waHref, label: C.whatsapp} : null,
        contact: {href: S.href.contact, label: C.contactUs}
      }
    : undefined;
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
    preserveLineBreaks: model.preserveLineBreaks,
    contact,
    unavailable: model.result.kind !== 'found'
  };
}
