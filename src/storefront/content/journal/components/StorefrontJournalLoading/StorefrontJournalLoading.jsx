import React from 'react';
import {Skeleton} from '../../../../../design-system/components/Skeleton/Skeleton.tsx';

export function StorefrontJournalLoading({message}) {
  return (
    <>
      <Skeleton shape="card" />
      <p role="status">
        <>{message}</>
      </p>
    </>
  );
}
