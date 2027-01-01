import React from 'react';
import {Gallery} from './Gallery.tsx';

export function Fixture() {
  const [slide, setSlide] = React.useState(0);
  return (
    <div style={{width: 320}}>
      <Gallery
        label="Product photos"
        slideLabel={(index, count) => index + ' of ' + count}
        images={[
          {src: '/assets/placeholder.svg', alt: 'Photo 1'},
          '/assets/placeholder.svg',
          {src: '/assets/placeholder.svg', alt: 'Photo 3'}
        ]}
        onIndexChange={setSlide}
      />
      <span data-test="active-slide">{slide}</span>
    </div>
  );
}
