'use client';

import React, {useContext, useRef, useState} from 'react';
import {StorefrontPageContext} from '../../session/page-context';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {vfAssetBase} from '../../../platform/browser/environment.js';
import {customerSessionAction} from '../customer-session-client.ts';
import {View} from './SignInView.jsx';

export default function PublicSignInScreen({copy}) {
  const props = useContext(StorefrontPageContext);
  const S = vfShellNavigation(props, 'signin');
  const vfAnnouncement = useStorefrontPage(props, 'signin');
  const pendingRef = useRef(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState(undefined);
  /** @type {import('../customer-contract.ts').CredentialControls} */
  const credentials = {
    emailLabel: copy.email,
    passwordLabel: copy.password,
    submitLabel: copy.signIn,
    pending,
    error: failure,
    async submit(input) {
      if (pendingRef.current) return;
      pendingRef.current = true;
      setPending(true);
      setFailure(undefined);
      const result = await customerSessionAction(
        vfAssetBase() + 'api/customer-session/',
        'POST',
        input
      );
      if (result.kind === 'accepted') {
        location.replace(S.href.account);
        return;
      }
      setFailure(
        result.kind === 'invalid'
          ? copy.invalid
          : result.kind === 'limited'
            ? copy.limited
            : copy.unavailable
      );
      pendingRef.current = false;
      setPending(false);
    }
  };
  return (
    <View
      v={{
        ...S,
        vfAnnouncement,
        signInStep: 'credentials',
        t: {...S.t, inA: copy.signIn},
        credentials
      }}
    />
  );
}
