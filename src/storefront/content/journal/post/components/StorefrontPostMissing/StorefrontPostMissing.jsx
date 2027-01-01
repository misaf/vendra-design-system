import React from 'react';
import {Button} from '../../../../../../design-system/components/Button/Button.tsx';
import {EmptyState} from '../../../../../../design-system/components/EmptyState/EmptyState.tsx';

export function StorefrontPostMissing({title, backLabel, journalHref}) {
  return (
    <>
      <EmptyState title={title} headingLevel={1} />
      <Button href={journalHref}>
        <>{backLabel}</>
      </Button>
    </>
  );
}
