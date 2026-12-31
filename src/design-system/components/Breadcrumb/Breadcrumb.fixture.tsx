import React from 'react';
import {Breadcrumb} from './Breadcrumb.tsx';

export function Fixture() {
  const [opened, setOpened] = React.useState('');
  const [count, setCount] = React.useState(0);
  return (
    <div className="tw:grid tw:gap-4">
      <Breadcrumb
        items={[
          {label: 'Shop', href: '#shop'},
          {
            label: 'Flower boxes',
            href: '#boxes',
            onClick: event => {
              event.preventDefault();
              setOpened('boxes');
            }
          },
          {label: 'Ivory Morning box', href: '#current', onClick: () => setOpened('current')}
        ]}
      />
      <output data-test="opened">{opened}</output>
      <Breadcrumb
        label="In-place breadcrumb"
        items={[
          {label: 'Previous', onClick: () => setCount(value => value + 1)},
          {label: 'Current'}
        ]}
      />
      <output data-test="action-count">{count}</output>
    </div>
  );
}
