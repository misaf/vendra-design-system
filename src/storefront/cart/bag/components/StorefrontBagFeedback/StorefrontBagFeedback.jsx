import React from 'react';
import {Alert} from '../../../../../design-system/components/Alert/Alert.tsx';
import {Button} from '../../../../../design-system/components/Button/Button.tsx';
import {EmptyState} from '../../../../../design-system/components/EmptyState/EmptyState.tsx';

export function StorefrontBagFeedback({variant, labels, onAction = undefined, href = undefined}) {
  if (variant === 'removed')
    return (
      <div className="vf-bag-undo tw:mb-4">
        <Alert
          title={labels.title}
          action={
            <Button id="vf-bag-undo" data-vf-keep-focus variant="secondary" onClick={onAction}>
              {labels.action}
            </Button>
          }
        />
      </div>
    );
  return (
    <div className="vf-bag-empty tw:flex tw:flex-col tw:items-center tw:py-7 tw:px-0 tw:gap-4h">
      <EmptyState
        icon="shopping-bag"
        headingLevel={1}
        title={labels.title}
        titleAccent={labels.accent}
        body={labels.body}
      />
      <Button variant="primary" href={href} onClick={onAction}>
        <>{labels.action}</>
      </Button>
    </div>
  );
}
