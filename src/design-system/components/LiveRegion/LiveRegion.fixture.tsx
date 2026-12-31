import React from 'react';
import {LiveRegion} from './LiveRegion.tsx';

export function Fixture({lang = 'en'}: {lang?: string}) {
  const [count, setCount] = React.useState(0);
  return (
    <div>
      <button type="button" onClick={() => setCount(n => n + 1)}>
        {lang === 'fa' ? 'افزودن به سبد' : 'Add to bag'}
      </button>
      <button type="button" onClick={() => setCount(0)}>
        {lang === 'fa' ? 'پاک کردن' : 'Clear'}
      </button>
      <LiveRegion id="bag-status">
        {count ? (lang === 'fa' ? `${count} در سبد خرید` : `${count} in your bag`) : ''}
      </LiveRegion>
      <LiveRegion
        politeness="assertive"
        atomic={false}
        id="errors"
        className="custom-region"
        style={{color: 'inherit'}}
        data-test="error-region"
        aria-relevant="additions text"
        ref={element => {
          if (element) element.dataset.refTag = element.tagName;
        }}
      >
        {lang === 'fa' ? 'پرداخت ناموفق بود' : 'Payment failed'}
      </LiveRegion>
    </div>
  );
}
