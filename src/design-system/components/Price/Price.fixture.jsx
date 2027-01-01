import React from 'react';
import {Price} from './Price.tsx';

export function Fixture() {
  return (
    <div>
      <Price value="490,000 Toman" compareAt="560,000 Toman" className="reduced" />
      <Price value="2,400,000 Toman" size="lg" className="plain" />
      <div style={{fontSize: 18}}>
        <Price value={0} className="inherited" />
      </div>
      <Price value={<b>۴۹۰٬۰۰۰ تومان</b>} size="sm" className="localized" data-amount="490000" />
      <Price value="100" size="md" className="medium" style={{color: 'rgb(20, 40, 60)'}} />
    </div>
  );
}
