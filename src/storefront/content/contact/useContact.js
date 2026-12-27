import React from 'react';
import {VF_NAV} from '../../../platform/browser/page-focus.js';
import {vfCopy} from './copy.js';
import {contactProvider} from './contact-provider.js';
import {mobile as vfMobile} from '../../../design-system/utils/input.js';
import {vfLoadLeaflet} from '../../../platform/browser/integrations/leaflet.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {VF_STORE, vfCopyLanguage} from '../../store/store-config.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {vfInquiryFailure} from '../../../platform/browser/integrations/api-errors.js';
import {useStorefrontApi} from '../../session/useStorefrontApi.js';
const FIELDS = [
  ['name', 'vf-cname'],
  ['phone', 'vf-cphone'],
  ['email', 'vf-cemail'],
  ['msg', 'vf-cmsg']
];

export function useContact(props) {
  const getApi = useStorefrontApi();
  const S = vfShellNavigation(props, 'contact');
  const C = vfCopy(S);
  const provider = contactProvider(props, S, C, getApi);
  const {action} = provider;
  const [form, setForm] = React.useState({
    draft: /** @type {Partial<Record<'name' | 'phone' | 'email' | 'msg', string>>} */ ({}),
    sent: false,
    completion: undefined,
    apiError: '',
    apiFields: /** @type {Record<string, string>} */ ({}),
    busy: false,
    submitted: false
  });
  const pending = React.useRef(false);
  const [mapFailed, setMapFailed] = React.useState(false);
  const [, refreshHours] = React.useReducer(tick => tick + 1, 0);
  const vfAnnouncement = useStorefrontPage(props, 'contact', {
    structuredData: provider.structuredData
  });
  React.useEffect(() => {
    const interval = setInterval(refreshHours, 60_000);
    return () => clearInterval(interval);
  }, []);

  const errorLanguage = vfCopyLanguage(S.lang, S.localeSettings);
  // Restore defaults from the signed-in profile once the browser session is ready.
  // A customer edit takes precedence, including an explicitly cleared field.
  const {name, phone, email, msg} = {
    name: '',
    phone: '',
    email: '',
    msg: '',
    ...provider.prefill,
    ...form.draft
  };
  const replyEmail = email.trim();
  const replyPhone = vfMobile(phone);
  // The studio needs a valid mobile unless the visitor leaves an email instead.
  const invalid = {
    name: action.required.name && !name.trim(),
    phone: action.required.phoneOrEmail && (phone.trim() || !replyEmail) && !replyPhone,
    email:
      (action.required.email || !!replyEmail) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyEmail),
    msg: !msg.trim()
  };
  const {details} = provider;
  const places = details.map
    ? [
        {
          id: 'studio',
          label: details.map.label,
          title: details.map.title,
          location: details.map.location,
          onSelect: () => window.open(details.directions[0].href, '_blank', 'noopener')
        }
      ]
    : [];
  const validationCopy = {
    ...C,
    nameErr: provider.requiredNameError,
    emailErr: replyEmail ? C.emailErr : provider.requiredEmailError || C.emailErr
  };
  const localErrors = Object.fromEntries(
    FIELDS.filter(([key]) => form.submitted && invalid[key]).map(([key]) => [
      key,
      validationCopy[key + 'Err']
    ])
  );
  const fieldErrors = {...localErrors, ...form.apiFields};
  const problems = FIELDS.filter(([key]) => fieldErrors[key]).map(([key, target]) => ({
    text: fieldErrors[key],
    target
  }));
  const field = key => value =>
    setForm(current => {
      const apiFields = {...current.apiFields};
      delete apiFields[key];
      return {...current, draft: {...current.draft, [key]: value}, apiFields};
    });
  // The studio on a read-only map (PlacesMap), with the store's tiles.
  const placesView = details.map
    ? {
        places,
        load: vfLoadLeaflet,
        tiles: {url: VF_STORE.map.tiles, attribution: VF_STORE.map.attribution},
        center: VF_STORE.map.center,
        zoom: VF_STORE.map.zoom,
        fail: () => setMapFailed(true)
      }
    : undefined;
  return {
    ...S,
    vfAnnouncement,
    placesView,
    required: action.required,
    t: {
      ...S.t,
      ...C,
      ...provider.copy,
      ...(form.completion === 'preview' ? {okT: C.demoTitle, okP: C.demoBody} : {}),
      instagram: C.labels.instagram,
      editMessage: C.labels.returnToForm
    },
    ...details,
    studioMap: !!details.map && !mapFailed,
    hasDirections: details.directions.length > 0,
    apiError: form.apiError,
    busy: form.busy,
    email,
    setEmail: field('email'),
    emailErr: fieldErrors.email,
    sent: form.sent,
    notSent: !form.sent,
    editMessage: () => {
      setForm(current => ({...current, sent: false}));
      VF_NAV.focusById('vf-cmsg');
    },
    name,
    nameErr: fieldErrors.name,
    phone,
    setName: field('name'),
    setPhone: field('phone'),
    phoneHint: provider.phoneHint,
    phoneErr: fieldErrors.phone,
    msg,
    setMsg: field('msg'),
    msgErr: fieldErrors.msg,
    // After a failed send, what to fix in form order, each linking to its field.
    problems,
    send: async () => {
      if (pending.current) return;
      // One problem goes straight to its field; several go to the summary that lists them.
      const wrong = FIELDS.filter(([key]) => invalid[key]);
      if (wrong.length) {
        setForm(current => ({...current, submitted: true}));
        VF_NAV.focusById(wrong.length > 1 ? 'vf-contact-errors' : wrong[0][1]);
        return;
      }
      pending.current = true;
      setForm(current => ({...current, busy: true, submitted: true, apiFields: {}, apiError: ''}));
      let result;
      try {
        result = await action.submit({
          name: name.trim(),
          phone: action.required.phoneOrEmail ? (phone ? replyPhone : null) : phone.trim() || null,
          email: replyEmail,
          message: msg.trim()
        });
      } finally {
        pending.current = false;
      }
      if (result.kind === 'unavailable') {
        setForm(current => ({...current, busy: false}));
        return;
      }
      if (result.kind === 'rejected') {
        const {fields, apiError} = vfInquiryFailure(result.error, errorLanguage);
        const wrong = FIELDS.filter(([key]) => fields[key]);
        setForm(current => ({
          ...current,
          busy: false,
          apiFields: fields,
          apiError: result.limited ? C.live.limited : apiError
        }));
        VF_NAV.focusById(
          wrong.length > 1 ? 'vf-contact-errors' : wrong[0]?.[1] || 'vf-contact-api-error'
        );
        return;
      }
      setForm(current => ({
        ...current,
        sent: true,
        completion: result.kind,
        busy: false,
        apiFields: {},
        apiError: '',
        submitted: false
      }));
      VF_NAV.focusById('vf-contact-success');
    }
  };
}
