import {useLayoutEffect, useRef, useState, useSyncExternalStore} from 'react';
import {vfReadAnalyticsConsent} from '../../platform/browser/integrations/analytics.js';

const dismissalKey = 'vf-consent-dismissed';

function readHiddenConsent() {
  if (vfReadAnalyticsConsent()) return true;
  try {
    return sessionStorage.getItem(dismissalKey) === '1';
  } catch {
    return false;
  }
}

// Device storage is only read after hydration. The shell handles changes within this screen.
const subscribe = () => () => {};
const initialHidden = () => false;

export function useShellConsent(track) {
  const hiddenOnDevice = useSyncExternalStore(subscribe, readHiddenConsent, initialHidden);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);

  useLayoutEffect(() => {
    if (open) document.getElementById('vf-consent')?.focus();
    else if (trigger.current) {
      trigger.current.focus();
      trigger.current = null;
    }
  }, [open]);

  function hide() {
    setHidden(true);
    setOpen(false);
  }

  return {
    shown: open || (!hidden && !hiddenOnDevice),
    open(event) {
      trigger.current = event.currentTarget;
      setOpen(true);
    },
    choose(value) {
      track?.setConsent(value);
      hide();
    },
    close() {
      try {
        sessionStorage.setItem(dismissalKey, '1');
      } catch {}
      hide();
    }
  };
}
