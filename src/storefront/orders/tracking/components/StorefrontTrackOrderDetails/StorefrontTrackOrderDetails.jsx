import React from 'react';
import {Card} from '../../../../../design-system/components/Card/Card.tsx';
import {DetailList} from '../../../../../design-system/components/DetailList/DetailList.jsx';

/** @param {{rows: (import('../../../order-contract.ts').OrderDetailRow<React.ReactNode> | null | false)[]}} props */
export function StorefrontTrackOrderDetails({rows}) {
  return (
    <Card variant="sunken" padding={20}>
      <DetailList rows={rows} />
    </Card>
  );
}
