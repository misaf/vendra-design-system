// StorefrontSaved: the page inside the storefront shell.
import React from 'react';
import {StorefrontSavedState} from './components/StorefrontSavedState.jsx';
import {SectionHeader} from '../../../design-system/components/SectionHeader/SectionHeader.jsx';
import {asList} from '../../shell/ui/as-list.js';
import {StorefrontSavedLayout} from './components/StorefrontSavedLayout/StorefrontSavedLayout.jsx';
import {StorefrontSavedRemovalNotice} from './components/StorefrontSavedRemovalNotice/StorefrontSavedRemovalNotice.jsx';
import {StorefrontSavedResults} from './components/StorefrontSavedResults/StorefrontSavedResults.jsx';
import {StorefrontSavedEmpty} from './components/StorefrontSavedEmpty/StorefrontSavedEmpty.jsx';
import {StorefrontProductAdded} from '../../catalog/product/components/StorefrontProductAdded/StorefrontProductAdded.jsx';
import {Shell} from '../../shell/components/Shell.jsx';

export function View({v}) {
  const {saved} = v;
  const ready = saved.state === 'ready';
  const hasItems = ready && !!saved.items.length;
  const noItems = ready && !saved.items.length;
  return (
    <Shell
      v={v}
      content={
        <StorefrontSavedLayout
          showResults={hasItems}
          showEmpty={noItems}
          heading={
            <SectionHeader level="h1" eyebrow={v.countLabel} title={v.t?.hA} accent={v.t?.hB} />
          }
          notice={
            <>
              <StorefrontSavedState
                state={saved.state}
                labels={v.t}
                signInHref={v.href?.signin}
                retry={saved.retry}
              />
              {v.removedMessage ? (
                <StorefrontSavedRemovalNotice
                  message={v.removedMessage}
                  undo={{label: v.t?.undo, onClick: v.undoRemove}}
                />
              ) : null}
            </>
          }
          results={
            hasItems ? (
              <StorefrontSavedResults
                products={asList(saved.items)}
                labels={{photo: v.t?.photo, unsave: v.t?.unsave}}
                busy={saved.pending}
              />
            ) : null
          }
          added={
            v.addedOpen !== undefined ? (
              <StorefrontProductAdded
                open={v.addedOpen}
                onClose={v.closeAdded}
                lines={v.addedLines}
                sums={v.addedSums}
                checkout={{href: v.href?.bag, onClick: v.closeAdded}}
                undo={{label: v.t?.undoAdd, onClick: v.undoAdd}}
                labels={{
                  title: v.t?.added,
                  close: v.t?.dismiss,
                  checkout: v.t?.checkout,
                  continue: v.t?.keepShopping
                }}
              />
            ) : null
          }
          empty={
            noItems ? (
              <StorefrontSavedEmpty
                title={v.t?.emptyA}
                accent={v.t?.emptyB}
                body={v.t?.emptyP}
                browse={{href: v.href?.shop, label: v.t?.browse}}
              />
            ) : null
          }
        />
      }
      sticky={<></>}
    />
  );
}
