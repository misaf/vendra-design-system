'use client';

import React from 'react';
import {Icon} from '../Icon/Icon.tsx';
import {cx} from '../../utils/cx.js';
import {usePageLocale} from '../../utils/locale.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';
import {useMergedRef} from '../../utils/refs.js';
import type {RootAttributes} from '../../utils/root-attributes.js';

export interface OfflineNoticeProps extends Omit<RootAttributes<HTMLDivElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** Default: built-in "You’re offline. …" in the page's language */
  offlineText?: string;
  /** Default: built-in "You’re back online." */
  onlineText?: string;
  /** How long "back online" stays, in ms. Default 4000 */
  backFor?: number;
  className?: string;
  style?: React.CSSProperties;
}

// A slim band while the browser is offline, then "You’re back online." for a few seconds. The band
// is a polite live region that is always in the page (empty while online), so both changes are
// announced. On the server, and until the first effect, it is empty: navigator is read only there.
export function OfflineNotice({
  offlineText,
  onlineText,
  backFor = 4000,
  className,
  ref,
  ...rest
}: OfflineNoticeProps) {
  const {locale, ref: localeRef} = usePageLocale();
  const rootRef = useMergedRef(localeRef, ref);
  const text = useMessages(
    'OfflineNotice',
    messages,
    {offline: offlineText, online: onlineText},
    locale
  );
  const [state, setState] = React.useState<'online' | 'offline' | 'back'>('online');
  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const offline = () => {
      clearTimeout(timer);
      setState('offline');
    };
    const online = () => {
      setState(current => (current === 'offline' ? 'back' : current));
      clearTimeout(timer);
      timer = setTimeout(() => setState('online'), backFor);
    };
    if (navigator.onLine === false) offline();
    window.addEventListener('offline', offline);
    window.addEventListener('online', online);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', online);
    };
  }, [backFor]);
  return (
    <div
      {...rest}
      ref={rootRef}
      role="status"
      className={cx(
        'ag-offline',
        state !== 'online' && 'tw:component:flex ag-offline--' + state,
        className
      )}
    >
      {state !== 'online' && (
        <>
          <Icon name={state === 'offline' ? 'wifi-off' : 'circle-check'} size={16} />
          <span>{state === 'offline' ? text.offline : text.online}</span>
        </>
      )}
    </div>
  );
}
