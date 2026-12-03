import React from 'react';
import {vfCopy} from './copy.js';
import {vfAccountExists, vfAccountLogin, vfAccountSave} from '../account-data.js';
import {mobile as vfMobile} from '../../../design-system/utils/input.js';
import {vfShell} from '../../shell/shell-props.js';
import {vfPageRoute, vfRouteUrl} from '../../shell/routing.js';
import {usePageLogic} from '../../shell/page-state.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {useStorefrontAnalytics} from '../../session/useStorefrontAnalytics.js';
// Seconds before another code can be requested (ResendCode keeps the time).
const VF_SIGNIN_RESEND_SECONDS = 60;
export function useSignIn(props) {
  const track = useStorefrontAnalytics();
  const page = usePageLogic(props);
  const vfAnnouncement = useStorefrontPage(props, 'account');

  const [form, setForm] = React.useState({
    step: 'phone',
    phone: '',
    phoneTouched: false,
    code: '',
    phoneError: false,
    codeError: false,
    resent: false,
    name: '',
    isNew: false
  });
  const [focusRequest, setFocusRequest] = React.useState(/** @type {{id: string} | null} */ (null));
  React.useEffect(() => {
    if (focusRequest) document.getElementById(focusRequest.id)?.focus();
  }, [focusRequest]);

  const updateForm = patch => setForm(current => ({...current, ...patch}));
  const S = vfShell(page, 'account');
  const C = vfCopy(S);
  // Signing in from checkout goes back there; the mobile from the last order fills the field.
  const fromCheckout = vfPageRoute(props).next === 'delivery';
  const store = props.store;
  const last = store && store.lastOrder;
  const phone = form.phone || (form.phoneTouched ? '' : (last && last.delivery.senderPhone) || '');
  return {
    ...S,
    vfAnnouncement,
    termsLink: S.policyLink('terms'),
    privacyLink: S.policyLink('privacy'),
    t: {
      ...S.t,
      ...C
    },
    isPhone: form.step === 'phone',
    isCode: form.step === 'code',
    isOk: form.step === 'ok',
    // Greets the customer by first name when the account has one, never with a sample name;
    // a first sign-in is a welcome, not a welcome back.
    ...greeting(),
    phone,
    setPhone: value =>
      updateForm({
        phone: value,
        phoneTouched: true,
        phoneError: false
      }),
    phoneErr: form.phoneError ? C.phoneErr : undefined,
    // After a failed step, its problem as a summary linking to the field (the field takes focus).
    phoneProblems: form.phoneError ? [{text: C.phoneErr, target: 'vf-phone'}] : [],
    codeP: C.codeMessage(phone || '0912 000 0000'),
    // A new code can be sent once the wait ends.
    resendSeconds: VF_SIGNIN_RESEND_SECONDS,
    resentText: form.resent ? C.resent : '',
    resend: () => {
      updateForm({code: '', codeError: false, resent: true});
      setFocusRequest({id: 'vf-code'});
    },
    fromCheckout,
    notFromCheckout: !fromCheckout,
    backToCheckout: e => {
      if (!props.go) return;
      e?.preventDefault?.();
      props.go({view: 'bag', step: 'delivery'});
    },
    checkoutHref: vfRouteUrl({lang: S.lang, view: 'bag', step: 'delivery'}),
    code: form.code,
    // CodeInput hands over the cleaned code: Latin digits, at most five.
    setCode: code =>
      updateForm({
        code,
        codeError: false
      }),
    codeErr: form.codeError ? C.codeErr : undefined,
    codeProblems: form.codeError ? [{text: C.codeErr, target: 'vf-code'}] : [],
    send: () => {
      if (!vfMobile(phone)) {
        updateForm({
          phoneError: true
        });
        setFocusRequest({id: 'vf-phone'});
        return;
      }
      updateForm({
        step: 'code',
        phone,
        resent: false
      });
      setFocusRequest({id: 'vf-code'});
    },
    verify: () => verifyCode(form.code),
    // The code is checked as soon as all five digits are in (the hint says so), as when the
    // phone fills it from the SMS.
    completeCode: code => verifyCode(code),
    back: () => {
      updateForm({
        step: 'phone',
        code: '',
        resent: false
      });
    }
  };
  function greeting() {
    const first = (form.name || '').trim().split(/\s+/)[0];
    const [okTitle, okAccent] = (form.isNew ? C.okNew : C.okBack)(first);
    return {
      okTitle,
      okAccent,
      // Without a name, a link to the profile tab invites the customer to add one.
      namePrompt: first
        ? null
        : {
            text: C.okNameHint,
            label: C.okNameLink,
            href: vfRouteUrl({lang: S.lang, view: 'account', tab: 'profile'})
          }
    };
  }
  function verifyCode(code) {
    if (code.length !== 5) {
      updateForm({
        codeError: true
      });
      setFocusRequest({id: 'vf-code'});
      return;
    }
    const isNew = !vfAccountExists(form.phone);
    const account = vfAccountLogin(form.phone, S.lang);
    // The name given at checkout becomes the profile name when the account has none.
    if (
      last &&
      last.delivery.sender &&
      !account.profile.name &&
      vfMobile(last.delivery.senderPhone) === vfMobile(form.phone)
    ) {
      account.profile.name = last.delivery.sender;
      vfAccountSave(form.phone, account);
    }
    store?.syncCustomer?.({continueCheckout: fromCheckout});
    track?.event('login', {method: 'sms'});
    if (props.setLang) props.setLang(account.profile.locale);
    updateForm({
      step: 'ok',
      name: account.profile.name,
      isNew
    });
  }
}
