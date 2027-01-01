import React from 'react';
import {TrustSeal} from './TrustSeal.tsx';

export function Fixture() {
  const [image, setImage] = React.useState('/missing-retry.png');
  return (
    <div style={{display: 'flex', flexWrap: 'wrap', gap: 12}}>
      <TrustSeal kind="enamad" href="https://enamad.ir/" image="/missing-seal.png" />
      <TrustSeal kind="samandehi" href="https://samandehi.ir/" />
      <TrustSeal
        kind="enamad"
        href="https://enamad.ir/"
        image="/assets/placeholder.svg"
        label="Our eNamad seal"
      />
      <TrustSeal
        kind="merchant"
        href="https://issuer.example/verify?id=123&Code=a%2Bb"
        image={image}
      />
      <TrustSeal kind="constructor" href="https://issuer.example/" />
      <button onClick={() => setImage('/assets/placeholder.svg?retry=1')}>Retry image</button>
    </div>
  );
}
