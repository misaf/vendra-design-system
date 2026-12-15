import React from 'react';
import type {ReactNode} from 'react';

type FaqLayoutProps = {heading: ReactNode; questions: ReactNode; contact: ReactNode};

export function StorefrontFaqLayout({heading, questions, contact}: FaqLayoutProps) {
  return (
    <main id="main" tabIndex={-1} className="vf-info">
      <header className="vf-info-header tw:max-w-prose tw:flex tw:flex-col tw:gap-4 tw:mb-7">
        {heading}
      </header>
      <div
        className={
          contact
            ? 'vf-info-columns tw:grid tw:[grid-template-columns:minmax(0,1fr)_320px] tw:gap-7 tw:items-start'
            : 'tw:max-w-prose'
        }
      >
        <div className="vf-info-sections tw:flex tw:flex-col tw:gap-7 tw:min-w-0">{questions}</div>
        {contact && <aside className="tw:flex tw:flex-col tw:gap-5">{contact}</aside>}
      </div>
    </main>
  );
}
