'use client';

import React, {useContext} from 'react';
import {Button} from '../../design-system/components/Button/Button.jsx';
import {EmptyState} from '../../design-system/components/EmptyState/EmptyState.jsx';
import {StorefrontPageContext} from '../session/page-context';
import {Shell} from '../shell/components/Shell.jsx';
import {vfShellNavigation} from '../shell/navigation.js';
import {useStorefrontPage} from '../shell/page-lifecycle.js';
import {liveCatalogCopy} from './live-copy.js';

/** @param {{reason?: 'error' | 'restricted' | 'featureUnavailable', title?: string}} props */
export function CatalogNotice({reason = 'error', title}) {
  const props = useContext(StorefrontPageContext);
  return <Notice reason={reason} props={props} title={title} />;
}

function Notice({reason, props, title}) {
  const {lang, localeSettings, routeInfo} = props;
  const copy = liveCatalogCopy(lang, localeSettings);
  const view = routeInfo?.view ?? 'shop';
  const shell = vfShellNavigation(props, view);
  const vfAnnouncement = useStorefrontPage(props, view);
  return (
    <Shell
      v={{...shell, vfAnnouncement}}
      content={
        <main
          id="main"
          tabIndex={-1}
          className="vf-shopping vf-shopping--shop tw:mx-auto tw:flex tw:flex-col tw:gap-6"
        >
          <EmptyState
            icon="flower-2"
            headingLevel={1}
            title={title ?? copy[reason]}
            actions={
              reason === 'error' ? (
                <Button variant="secondary" onClick={() => location.reload()}>
                  {copy.retry}
                </Button>
              ) : (
                <Button variant="secondary" href={shell.href.shop}>
                  {copy.all}
                </Button>
              )
            }
          />
        </main>
      }
      sticky={<></>}
    />
  );
}
