import {publicInquiry, sampleInquiry} from '../inquiry-action.ts';
import {sendLiveInquiry} from './sendLiveInquiry.js';
import {profileDetails} from '../../store/profile-presentation.ts';
import {vfDirections} from '../../delivery/location.js';
import {VF_STORE, vfLocale, vfLocalize} from '../../store/store-config.js';
import {vfHoursText, vfOpeningStatus, vfHoursNotices} from '../../store/store-hours.js';
import {vfNow} from '../../../platform/browser/environment.js';
import {vfFloristData} from '../../shell/structured-data.js';
import {vfAccountLoad, vfAccountPhone} from '../../customer/account-data.js';

function samplePrefill() {
  const phone = vfAccountPhone();
  if (!phone) return {};
  const {profile} = vfAccountLoad(phone);
  return {name: profile.name || '', phone, email: profile.email || ''};
}

/** @returns {import('../content-contract.ts').ContactDetails} */
function publicDetails(profile, S, C) {
  const details = profile
    ? profileDetails(profile, S.lang, vfLocale(S.lang, S.localeSettings).tag)
    : undefined;
  const rows = [
    {icon: 'map-pin', label: C.rowLabels[0], value: details?.address},
    {icon: 'clock', label: C.rowLabels[1], value: details?.hours},
    {
      icon: 'phone',
      label: C.rowLabels[2],
      value: details?.phone?.label,
      details: details?.secondaryPhone ? [details.secondaryPhone.label] : []
    },
    {icon: 'mail', label: C.live.email, value: details?.email}
  ].flatMap(row => (row.value ? [{...row, value: row.value}] : []));
  return {
    rows,
    directions: details?.directions || [],
    phoneHref: details?.phone?.href,
    waHref: details?.whatsapp,
    instagram: details?.instagram
  };
}

/** @returns {import('../content-contract.ts').ContactDetails} */
function sampleDetails(S, C) {
  const now = vfNow();
  const directions = vfDirections(VF_STORE.studio, S.lang);
  const rows = [
    {
      icon: 'map-pin',
      label: C.rowLabels[0],
      value: S.t.address,
      details: VF_STORE.findUs ? [vfLocalize(VF_STORE.findUs, S.lang, S.localeSettings)] : []
    },
    {
      icon: 'clock',
      label: C.rowLabels[1],
      value: vfHoursText(S.lang),
      status: vfOpeningStatus(S.lang, now),
      details: vfHoursNotices(S.lang, now)
    },
    {icon: 'phone', label: C.rowLabels[2], value: '⁨' + S.phoneLabel + '⁩'},
    {icon: 'message-circle', label: C.rowLabels[3], value: S.waHref && '⁨' + S.phoneLabel + '⁩'},
    {icon: 'instagram', label: C.rowLabels[4], value: S.instagram && '⁨' + S.instagram.label + '⁩'}
  ].filter(row => row.value);
  return {
    rows,
    directions,
    phoneHref: S.phoneHref,
    waHref: S.waHref,
    instagram: S.instagram,
    map: directions.length
      ? {
          location: VF_STORE.studio,
          label: vfLocalize(VF_STORE.brand, S.lang, S.localeSettings),
          title: C.directionsTo
        }
      : undefined
  };
}

/** Select at the content provider boundary. Public contacts always use the local BFF. */
export function contactProvider(props, S, C, getApi) {
  if (props.live)
    return {
      action: publicInquiry(input => sendLiveInquiry(input, S.lang)),
      details: publicDetails(props.profile, S, C),
      prefill: {},
      structuredData: undefined,
      copy: {
        hA: C.live.headingA,
        hB: C.live.headingB,
        hP: C.live.intro,
        emailLabel: C.live.email,
        okP: C.live.accepted
      },
      requiredNameError: C.live.nameRequired,
      requiredEmailError: C.live.emailRequired,
      phoneHint: undefined
    };
  return {
    action: sampleInquiry(getApi, 'contact'),
    details: sampleDetails(S, C),
    prefill: props.ready !== false ? samplePrefill() : {},
    structuredData: [vfFloristData(S.lang, undefined, S.localeSettings)],
    copy: {},
    requiredNameError: undefined,
    requiredEmailError: undefined,
    phoneHint: C.phoneHint
  };
}
