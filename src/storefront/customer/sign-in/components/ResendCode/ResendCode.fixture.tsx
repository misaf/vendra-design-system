import React from 'react';
import {ResendCode} from './ResendCode.tsx';
import {VendraProvider} from '../../../../../design-system/components/VendraProvider/VendraProvider.jsx';
import type {AnalyticsEvent} from '../../../../../design-system/utils/analytics.js';

export function Fixture() {
  const [sent, setSent] = React.useState(0);
  const [events, setEvents] = React.useState<AnalyticsEvent[]>([]);
  const [seconds, setSeconds] = React.useState(90);
  const [mounted, setMounted] = React.useState(true);
  const ref = React.useRef<HTMLDivElement>(null);
  const [refId, setRefId] = React.useState('');
  return (
    <div>
      <VendraProvider onEvent={event => setEvents(previous => [...previous, event])}>
        {mounted && (
          <ResendCode
            id="resend-example"
            ref={ref}
            data-test="resend-root"
            seconds={seconds}
            onResend={() => setSent(count => count + 1)}
            className="tw:gap-4"
            style={{maxWidth: 420}}
          />
        )}
      </VendraProvider>
      <output data-test="sent">{sent}</output>
      <output data-test="events">{JSON.stringify(events)}</output>
      <button type="button" onClick={() => setRefId(ref.current?.id ?? '')}>
        Read resend ref
      </button>
      <output data-test="ref">{refId}</output>
      <button type="button" onClick={() => setSeconds(30)}>
        Use thirty seconds
      </button>
      <button type="button" onClick={() => setMounted(value => !value)}>
        {mounted ? 'Unmount countdown' : 'Mount countdown'}
      </button>
    </div>
  );
}
