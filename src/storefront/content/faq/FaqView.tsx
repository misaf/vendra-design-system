// StorefrontFaq: the page inside the storefront shell.
import React from 'react';
import {Button} from '../../../design-system/components/Button/Button.tsx';
import {EmptyState} from '../../../design-system/components/EmptyState/EmptyState.tsx';
import {StorefrontFaqLayout} from './components/StorefrontFaqLayout/StorefrontFaqLayout';
import {StorefrontPageHeading} from '../../shell/components/StorefrontPageHeading/StorefrontPageHeading';
import {StorefrontFaqQuestions} from './components/StorefrontFaqQuestions/StorefrontFaqQuestions';
import {StorefrontFaqContact} from './components/StorefrontFaqContact/StorefrontFaqContact';
import {Shell} from '../../shell/components/Shell.jsx';

import type {useFaq} from './useFaq.js';

export function View({v}: {v: ReturnType<typeof useFaq>}) {
  return (
    <Shell
      v={v}
      content={
        <StorefrontFaqLayout
          heading={
            <StorefrontPageHeading
              variant="info"
              eyebrow={v.t?.eyebrow}
              title={v.t?.titleA}
              accent={v.t?.titleB}
              intro={v.t?.intro}
            />
          }
          questions={
            !v.groups.length ? (
              <EmptyState
                icon="message-circle"
                headingLevel={2}
                title={v.unavailable ? v.t.unavailable : v.t.empty}
                actions={
                  v.unavailable ? (
                    <Button variant="secondary" onClick={() => location.reload()}>
                      {v.t.retry}
                    </Button>
                  ) : null
                }
              />
            ) : (
              <StorefrontFaqQuestions groups={v.groups} preserveLineBreaks={v.preserveLineBreaks} />
            )
          }
          contact={v.contact ? <StorefrontFaqContact {...v.contact} /> : null}
        />
      }
      sticky={<></>}
    />
  );
}
