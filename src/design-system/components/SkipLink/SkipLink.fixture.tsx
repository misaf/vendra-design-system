import React from 'react';
import {SkipLink} from './SkipLink.tsx';

export function Fixture({lang = 'en'}: {lang?: string}) {
  return (
    <div>
      <SkipLink>{lang === 'fa' ? 'رفتن به محتوا' : 'Skip to content'}</SkipLink>
      <nav aria-label="Site">
        <a href="#shop">Shop</a>
      </nav>
      <main id="main">
        <h1>Bouquets</h1>
        <SkipLink
          href="#details"
          className="custom-skip tw:text-lg"
          style={{marginTop: 16}}
          data-test="custom-skip"
          ref={element => {
            if (element) element.dataset.refTag = element.tagName;
          }}
        >
          Skip to details
        </SkipLink>
        <SkipLink href="#details" onClick={event => event.preventDefault()}>
          Cancel skip
        </SkipLink>
        <section id="details" tabIndex={0}>
          Details
        </section>
      </main>
    </div>
  );
}
