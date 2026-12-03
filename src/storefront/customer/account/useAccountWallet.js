import React from 'react';
import {useStorefrontApi, vfLiveStore} from '../../session/useStorefrontApi.js';
import {useStorefrontAnalytics} from '../../session/useStorefrontAnalytics.js';
import {vfAmountToInput} from '../../pricing/formatting.js';
import {vfTopUpAmount, vfTopUpError, vfWalletChange} from '../wallet.js';

const emptyTopUp = {value: '', preset: null, error: '', done: ''};

export function useAccountWallet({phone, doneMessage, onAccountChange}) {
  const track = useStorefrontAnalytics();
  const getApi = useStorefrontApi();
  const [form, setForm] = React.useState(emptyTopUp);
  const [busy, setBusy] = React.useState(false);
  const [focusRequest, setFocusRequest] = React.useState(/** @type {{id: string} | null} */ (null));
  const timer = React.useRef(null);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  React.useEffect(() => {
    if (focusRequest) document.getElementById(focusRequest.id)?.focus();
  }, [focusRequest]);

  // Keep the preset exact when its display in a currency with decimals rounds the amount.
  const amount =
    form.preset != null && form.value === vfAmountToInput(form.preset)
      ? form.preset
      : vfTopUpAmount(form.value);
  const error = vfTopUpError(amount);
  // The browser wallet supports demo payments. Live top-ups require server confirmation (docs/API.md B30).
  const canTopUp = !vfLiveStore(getApi());

  return {
    amount,
    error,
    canTopUp,
    value: form.value,
    validationError: form.error,
    done: form.done,
    busy,
    pick: value => setForm({...emptyTopUp, value: vfAmountToInput(value), preset: value}),
    setAmount: value => setForm(current => ({...current, value, error: '', done: ''})),
    submit: () => {
      // A second activation can arrive before React renders the pending button.
      if (timer.current != null || vfLiveStore(getApi())) return;
      if (error) {
        setForm(current => ({...current, error, done: ''}));
        setFocusRequest({id: 'vf-topup-amount'});
        return;
      }
      setBusy(true);
      setForm(current => ({...current, done: ''}));
      timer.current = setTimeout(() => {
        const next = vfWalletChange(phone, amount, {kind: 'topup'});
        timer.current = null;
        setBusy(false);
        if (!next) {
          setForm(current => ({...current, error: 'storage'}));
          return;
        }
        track?.event('top_up', {value: amount});
        onAccountChange(next);
        setForm({...emptyTopUp, done: doneMessage(amount)});
        setFocusRequest({id: 'vf-topup-done'});
      }, 600);
    }
  };
}
