import {useEffectEvent, useLayoutEffect, useRef, useState} from 'react';
import {vfPageRoute} from '../../shell/routing.js';
import {vfRetryLivePayment, vfVerifyPayment} from './payment-recovery.js';

/** @param {import('../../session/useStorefrontApi.js').GetStorefrontApi} getApi */
export function useCheckoutPayment(props, getApi, onPaid) {
  const [payment, updatePayment] = useState(null);
  const activeCheck = useRef(null);
  const committedOnPaid = useRef(null);
  useLayoutEffect(() => {
    committedOnPaid.current = onPaid;
  }, [onPaid]);

  function startCheck() {
    activeCheck.current?.abort();
    const check = new AbortController();
    activeCheck.current = check;
    return {signal: check.signal, setPayment: updatePayment};
  }

  function verify(number, result, api) {
    vfVerifyPayment(
      number,
      result,
      {
        ...startCheck(),
        onPaid: record => {
          updatePayment(null);
          committedOnPaid.current(record);
        }
      },
      api
    );
  }

  const {paymentOrder, paymentResult} = vfPageRoute(props);
  const checkReturn = useEffectEvent(() => {
    if (paymentOrder !== undefined) verify(paymentOrder, paymentResult, getApi());
  });
  useLayoutEffect(() => {
    // Let the session synchronize the bank return address before starting the first check.
    const timer = setTimeout(() => checkReturn(), 0);
    return () => {
      clearTimeout(timer);
      // Checkout remounts on a customer change.
      activeCheck.current?.abort();
    };
  }, [getApi, paymentOrder, paymentResult]);

  return {
    payment,
    setPayment(next) {
      activeCheck.current?.abort();
      updatePayment(next);
    },
    verify,
    retryLive(current, api) {
      // The bank return keeps recovery accessible even when the checkout bag is unavailable.
      vfRetryLivePayment(current, startCheck(), api);
    }
  };
}
