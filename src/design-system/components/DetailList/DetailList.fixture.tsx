import React from 'react';
import {DetailList} from './DetailList.tsx';

export function Fixture() {
  const ref = React.useRef<HTMLDListElement>(null);
  const [long, setLong] = React.useState(false);
  return (
    <div style={{maxWidth: 420}}>
      <DetailList
        ref={ref}
        id="custom-details"
        data-test="details"
        className="tw:gap-4"
        style={{marginInlineStart: 3}}
        aria-describedby="details-description"
        rows={[
          {label: 'Order', value: 'VN-10522'},
          null,
          {icon: 'truck', label: 'Delivery', value: 'Tomorrow, 09:00–12:00'},
          false,
          {label: 'Total', value: '4,600,000 Toman'},
          long && {
            icon: 'receipt',
            label: <span>Reference</span>,
            value: <span dir="ltr">{'A'.repeat(160)}</span>
          }
        ]}
      />
      <span id="details-description">Order and delivery details</span>
      <button onClick={() => ref.current?.setAttribute('data-ref', 'ready')}>
        Check details ref
      </button>
      <button onClick={() => setLong(true)}>Show long reference</button>
    </div>
  );
}
