import React from 'react';
import {Badge} from '../../../../../design-system/components/Badge/Badge.tsx';
import {Button} from '../../../../../design-system/components/Button/Button.tsx';
import {Card} from '../../../../../design-system/components/Card/Card.tsx';
import {DetailList} from '../../../../../design-system/components/DetailList/DetailList.tsx';
import {EmptyState} from '../../../../../design-system/components/EmptyState/EmptyState.jsx';
import {StorefrontStepProgress} from '../../../../shell/components/StorefrontStepProgress/StorefrontStepProgress.jsx';

/** @param {import('../../../../orders/order-contract.ts').OrderConfirmationPresentation<React.ReactNode>} props */
export function StorefrontCheckoutConfirmation({progress, heading, status, rows, account, links}) {
  return (
    <>
      {progress && (
        <StorefrontStepProgress
          steps={progress.steps}
          current={progress.current}
          labels={progress.labels}
          formatNumber={progress.formatNumber}
          captionFormat={progress.captionFormat}
        />
      )}
      <EmptyState
        icon="check"
        tone="accent"
        eyebrow={heading.eyebrow}
        title={heading.title}
        titleAccent={heading.accent}
        body={heading.body}
        headingLevel={1}
      />
      <Badge tone="accent">
        <>{status}</>
      </Badge>
      <div className="tw:w-full">
        <DetailList rows={rows} />
      </div>
      {account.visible ? (
        <>
          <div className="tw:w-full">
            <Card variant="sunken" padding={20}>
              <div className="vf-checkout-account tw:flex tw:items-center tw:justify-between tw:gap-4 tw:flex-wrap">
                <div className="tw:flex tw:flex-col tw:gap-1 tw:[flex:1_1_260px]">
                  <h2 className="tw:m-0 tw:text-md tw:font-medium">
                    <>{account.title}</>
                  </h2>
                  <p className="tw:m-0 tw:text-sm tw:text-secondary">
                    <>{account.body}</>
                  </p>
                </div>
                <Button variant="secondary" iconStart="user" href={account.href}>
                  <>{account.label}</>
                </Button>
              </div>
            </Card>
          </div>
        </>
      ) : null}
      <div className="tw:flex tw:gap-3 tw:flex-wrap tw:justify-center">
        {links.track && (
          <Button variant="primary" iconStart="package-search" href={links.track.href}>
            <>{links.track.label}</>
          </Button>
        )}
        <Button variant="secondary" href={links.shop.href}>
          <>{links.shop.label}</>
        </Button>
      </div>
    </>
  );
}
