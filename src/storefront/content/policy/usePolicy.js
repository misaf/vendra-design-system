// Page behavior. Edit here, then run npm run build.
import {VF_POLICY_UPDATED, vfCopy} from './copy.js';
import {dates} from '../../../design-system/utils/dates.js';
import {vfCopyLanguage} from '../../store/store-config.js';
import {VF_FA_DIGITS} from '../../pricing/formatting.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {VF_POLICIES} from '../policy-documents.js';
import {vfPageRoute} from '../../shell/routing.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
export function usePolicy(props) {
  const vfAnnouncement = useStorefrontPage(props, 'policy');

  const S = vfShellNavigation(props, 'policy');
  const L = S.lang;
  // A standalone page can be given props.doc; the site opens policy/<doc>/.
  const id = props.doc ?? vfPageRoute(props).id ?? VF_POLICIES[0];
  const C = vfCopy(S, false);
  const docId = C.docs[id] ? id : VF_POLICIES[0];
  /** @type {{title: string, intro: string, sections: {title: string, paras?: string[], items?: string[]}[]}} */
  const d = C.docs[docId];
  // The document's own date: Jalali in Persian, Gregorian in English.
  const updated = VF_POLICY_UPDATED[docId];
  /** @type {import('../content-contract.ts').PolicyModel} */
  const model = {
    notice: {title: C.sampleT, body: C.sampleP},
    document: {
      title: d.title,
      intro: d.intro,
      updatedIso: updated,
      updatedText: dates.fullDate(
        dates.fromIso(updated),
        dates.locale(vfCopyLanguage(L, S.localeSettings))
      ),
      sections: d.sections.map((x, i) => ({
        id: 's' + (i + 1),
        href: '#s' + (i + 1),
        title: (L === 'fa' ? VF_FA_DIGITS(i + 1) : i + 1) + '. ' + x.title,
        paras: (x.paras || []).map(text => ({text})),
        hasItems: !!x.items?.length,
        items: (x.items || []).map(text => ({text}))
      }))
    }
  };
  return {
    ...S,
    vfAnnouncement,
    t: {
      ...S.t,
      ...C
    },
    doc: model.document,
    notice: model.notice
  };
}
