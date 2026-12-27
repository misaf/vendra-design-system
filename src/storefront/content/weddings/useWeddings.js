import React from 'react';
import {VF_NAV} from '../../../platform/browser/page-focus.js';
import {vfCopy} from './copy.js';
import {VF_PRODUCT_PLACEHOLDER} from '../../catalog/catalog.js';
import {mobile as vfMobile} from '../../../design-system/utils/input.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {vfAssetBase, vfNow} from '../../../platform/browser/environment.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {vfInquiryFailure} from '../../../platform/browser/integrations/api-errors.js';
import {useStorefrontApi} from '../../session/useStorefrontApi.js';
import {sampleInquiry} from '../inquiry-action.ts';

const FIELDS = [
  ['name', 'vf-wname'],
  ['email', 'vf-wemail'],
  ['phone', 'vf-wphone'],
  ['msg', 'vf-wmsg']
];

export function useWeddings(props) {
  const getApi = useStorefrontApi();
  const action = sampleInquiry(getApi, 'weddings');
  const vfAnnouncement = useStorefrontPage(props, 'weddings');
  const S = vfShellNavigation(props, 'weddings');
  const [form, setForm] = React.useState({
    sent: false,
    completion: undefined,
    email: '',
    apiError: '',
    apiFields: /** @type {Record<string, string>} */ ({}),
    busy: false,
    name: '',
    phone: '',
    invalidName: false,
    invalidPhone: false,
    guests: '',
    wDate: '',
    notes: '',
    type: '',
    budget: ''
  });
  const pending = React.useRef(false);
  const C = vfCopy(S);
  /** @type {import('../content-contract.ts').WeddingsContent} */
  const content = {
    gallery: [1, 2, 3].map(n => ({
      src: vfAssetBase() + VF_PRODUCT_PLACEHOLDER,
      alt: C.galleryTitle + ' ' + S.n(n)
    })),
    process: C.steps,
    services: C.sv.map(([icon, title, body, price]) => ({icon, title, body, price}))
  };
  const localErrors = {
    name: form.invalidName ? C.nameErr : undefined,
    phone: form.invalidPhone ? C.phoneErr : undefined
  };
  /** @type {Record<string, string | undefined>} */
  const fieldErrors = {...localErrors, ...form.apiFields};
  const problems = FIELDS.filter(([key]) => fieldErrors[key]).map(([key, target]) => ({
    text: fieldErrors[key],
    target
  }));
  const field =
    (key, apiKey = key, clear = {}) =>
    value =>
      setForm(current => {
        const apiFields = {...current.apiFields};
        delete apiFields[apiKey];
        return {...current, [key]: value, ...clear, apiFields};
      });
  return {
    ...S,
    vfAnnouncement,
    t: {
      ...S.t,
      ...C,
      ...(form.completion === 'preview' ? {okT: C.demoTitle, okP: C.demoBody} : {}),
      editMessage: C.labels.returnToForm
    },
    ...content,
    guests: form.guests,
    setGuests: field('guests', 'msg'),
    wDate: form.wDate,
    setWDate: field('wDate', 'msg'),
    today: (() => {
      const d = vfNow();
      return (
        d.getFullYear() +
        '-' +
        String(d.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(d.getDate()).padStart(2, '0')
      );
    })(),
    apiError: form.apiError,
    busy: form.busy,
    email: form.email,
    setEmail: field('email'),
    sent: form.sent,
    notSent: !form.sent,
    editMessage: () => {
      setForm(current => ({...current, sent: false}));
      VF_NAV.focusById('vf-wname');
    },
    name: form.name,
    setName: field('name', 'name', {invalidName: false}),
    nameErr: fieldErrors.name,
    phone: form.phone,
    setPhone: field('phone', 'phone', {invalidPhone: false}),
    phoneErr: fieldErrors.phone,
    // After a failed send, what to fix in form order, each linking to its field.
    problems,
    emailErr: fieldErrors.email,
    msgErr: fieldErrors.msg,
    type: form.type,
    budget: form.budget,
    setType: field('type', 'msg'),
    setBudget: field('budget', 'msg'),
    notes: form.notes,
    setNotes: field('notes', 'msg'),
    types: C.types,
    budgets: C.budgets,
    send: async () => {
      if (pending.current) return;
      const invalidName = !form.name.trim();
      const phone = vfMobile(form.phone);
      const invalidPhone = !phone;
      if (invalidName || invalidPhone) {
        setForm(current => ({...current, invalidName, invalidPhone}));
        // One problem goes straight to its field; both go to the summary that lists them.
        VF_NAV.focusById(
          invalidName && invalidPhone ? 'vf-wedding-errors' : invalidName ? 'vf-wname' : 'vf-wphone'
        );
        return;
      }
      pending.current = true;
      setForm(current => ({...current, busy: true, apiFields: {}, apiError: ''}));
      let result;
      try {
        result = await action.submit({
          name: form.name,
          phone,
          email: form.email,
          message:
            [form.type, form.wDate, form.budget, form.guests, form.notes]
              .filter(Boolean)
              .join(' · ') || 'Wedding inquiry'
        });
      } finally {
        pending.current = false;
      }
      if (result.kind === 'unavailable') {
        setForm(current => ({...current, busy: false}));
        return;
      }
      if (result.kind === 'rejected') {
        const {fields, apiError} = vfInquiryFailure(result.error, S.lang);
        const wrong = FIELDS.filter(([key]) => fields[key]);
        setForm(current => ({...current, busy: false, apiFields: fields, apiError}));
        VF_NAV.focusById(
          wrong.length > 1 ? 'vf-wedding-errors' : wrong[0]?.[1] || 'vf-wedding-api-error'
        );
        return;
      }
      setForm(current => ({
        ...current,
        sent: true,
        completion: result.kind,
        busy: false,
        apiFields: {},
        apiError: ''
      }));
      VF_NAV.focusById('vf-weddings-success');
    }
  };
}
